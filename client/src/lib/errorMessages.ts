export function getErrorMessage(error: any): string {
  // Check for specific error status codes
  if (error.message) {
    const message = error.message.toLowerCase();
    
    // Service unavailable errors
    if (message.includes('503') || message.includes('service unavailable')) {
      return "We're experiencing technical difficulties. Please try again in a few moments.";
    }
    
    // Network errors
    if (message.includes('network') || message.includes('fetch failed')) {
      return "Connection error. Please check your internet and try again.";
    }
    
    // Server errors
    if (message.includes('500') || message.includes('internal server')) {
      return "Something went wrong on our end. Please try again later.";
    }
    
    // Timeout errors
    if (message.includes('timeout')) {
      return "The request took too long. Please try again.";
    }
    
    // Bad request errors
    if (message.includes('400')) {
      return "Invalid request. Please check your input and try again.";
    }
    
    // Not found errors
    if (message.includes('404')) {
      return "The requested resource was not found.";
    }
    
    // Return the original message if it's user-friendly
    if (error.message.length < 100 && !message.includes('error')) {
      return error.message;
    }
  }
  
  // Default user-friendly message
  return "An unexpected error occurred. Please try again.";
}