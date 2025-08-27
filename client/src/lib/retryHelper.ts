import { getErrorMessage } from "./errorMessages";

interface RetryOptions {
  maxAttempts?: number;
  delayMs?: number;
  onRetry?: (attempt: number, error: any) => void;
  onFail?: (error: any) => void;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    delayMs = 1000,
    onRetry,
    onFail
  } = options;

  let lastError: any;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt < maxAttempts) {
        // Don't retry on client errors (4xx)
        const message = error?.message?.toLowerCase() || '';
        if (message.includes('400') || message.includes('401') || 
            message.includes('403') || message.includes('404')) {
          throw error;
        }
        
        if (onRetry) {
          onRetry(attempt, error);
        }
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }

  if (onFail) {
    onFail(lastError);
  }

  throw lastError;
}

// Queue for failed operations that can be retried later
interface QueuedOperation {
  id: string;
  type: 'deposit' | 'withdrawal' | 'subscription';
  operation: () => Promise<any>;
  timestamp: number;
  attempts: number;
}

class OperationQueue {
  private queue: QueuedOperation[] = [];
  private processing = false;
  private storageKey = 'earnflow_operation_queue';

  constructor() {
    // Load any queued operations from localStorage
    this.loadQueue();
    // Process queue on initialization
    this.processQueue();
  }

  private loadQueue() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load operation queue:', error);
    }
  }

  private saveQueue() {
    try {
      // Only save metadata, not the actual functions
      const metadata = this.queue.map(op => ({
        id: op.id,
        type: op.type,
        timestamp: op.timestamp,
        attempts: op.attempts
      }));
      localStorage.setItem(this.storageKey, JSON.stringify(metadata));
    } catch (error) {
      console.error('Failed to save operation queue:', error);
    }
  }

  add(operation: Omit<QueuedOperation, 'id' | 'timestamp' | 'attempts'>) {
    const queuedOp: QueuedOperation = {
      ...operation,
      id: `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      attempts: 0
    };
    
    this.queue.push(queuedOp);
    this.saveQueue();
    this.processQueue();
  }

  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const operation = this.queue[0];
      
      try {
        await withRetry(operation.operation, {
          maxAttempts: 3,
          delayMs: 2000
        });
        
        // Success - remove from queue
        this.queue.shift();
        this.saveQueue();
      } catch (error) {
        operation.attempts++;
        
        // If max attempts reached, remove from queue
        if (operation.attempts >= 3) {
          this.queue.shift();
        } else {
          // Move to end of queue
          this.queue.push(this.queue.shift()!);
        }
        
        this.saveQueue();
        
        // Wait before trying next operation
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }

    this.processing = false;
  }

  getQueuedOperations() {
    return this.queue.map(op => ({
      id: op.id,
      type: op.type,
      timestamp: op.timestamp,
      attempts: op.attempts
    }));
  }

  clear() {
    this.queue = [];
    this.saveQueue();
  }
}

export const operationQueue = new OperationQueue();