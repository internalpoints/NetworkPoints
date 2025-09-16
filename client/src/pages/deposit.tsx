import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { getErrorMessage } from "@/lib/errorMessages";
import { withRetry, operationQueue } from "@/lib/retryHelper";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Sidebar from "@/components/sidebar";
import { DollarSign, Upload, CreditCard } from "lucide-react";

export default function Deposit() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  
  // Fetch payment settings from API
  const { data: paymentSettings } = useQuery<any>({
    queryKey: ['/api/admin/payment-settings'],
  });

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const depositMutation = useMutation({
    mutationFn: async ({ amount, description, file }: { 
      amount: string; 
      description: string; 
      file: File | null;
    }) => {
      const submitDeposit = async () => {
        const formData = new FormData();
        formData.append('amount', amount);
        formData.append('description', description);
        if (file) {
          formData.append('paymentProof', file);
        }

        const response = await fetch('/api/deposit', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`${response.status}: ${text}`);
        }

        return response.json();
      };

      // Try with automatic retry
      return await withRetry(submitDeposit, {
        maxAttempts: 3,
        delayMs: 2000,
        onRetry: (attempt) => {
          toast({
            title: "Retrying...",
            description: `Attempt ${attempt + 1} of 3`,
          });
        },
        onFail: () => {
          // Queue for later retry if still failing
          operationQueue.add({
            type: 'deposit',
            operation: submitDeposit
          });
          toast({
            title: "Queued for retry",
            description: "Your deposit will be submitted when connection is restored",
          });
        }
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Deposit submitted for approval!",
      });
      setAmount('');
      setDescription('');
      setPaymentProof(null);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPaymentProof(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (!paymentProof) {
      toast({
        title: "Error",
        description: "Please upload payment proof",
        variant: "destructive",
      });
      return;
    }

    depositMutation.mutate({ amount, description, file: paymentProof });
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <Sidebar />
        
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Make a Deposit</h1>
              <p className="text-slate-600">Add funds to your account balance</p>
            </div>

            {/* Bank Details */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  <CreditCard className="mr-2 h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold text-slate-900">Payment Instructions</h3>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <p className="text-sm text-slate-600 mb-2">Send payment to:</p>
                  <div className="space-y-1 font-mono text-sm">
                    <p><strong>Bank:</strong> {paymentSettings?.bankName || 'Easypaisa'}</p>
                    <p><strong>Account Title:</strong> {paymentSettings?.accountTitle || 'Shahzaib Pervaiz'}</p>
                    <p><strong>Account/Phone:</strong> {paymentSettings?.accountNumber || '03418343506'}</p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <p className="text-sm text-slate-600 mb-1">For support contact:</p>
                    <p className="text-sm font-mono"><strong>WhatsApp:</strong> 03418343506</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Deposit Form */}
            <Card>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="amount">Deposit Amount (PKR)</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 text-sm">PKR</span>
                      <Input
                        id="amount"
                        type="number"
                        min="1"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="pl-10"
                        required
                        data-testid="input-amount"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add a note about this deposit"
                      className="mt-1"
                      data-testid="input-description"
                    />
                  </div>

                  <div>
                    <Label htmlFor="payment-proof">Payment Proof *</Label>
                    <div className="mt-1">
                      <Input
                        id="payment-proof"
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleFileChange}
                        required
                        data-testid="input-payment-proof"
                      />
                      <p className="text-sm text-slate-600 mt-1">
                        Upload a screenshot or receipt of your payment (JPG, PNG, or PDF)
                      </p>
                    </div>
                    {paymentProof && (
                      <div className="mt-2 text-sm text-green-600 flex items-center">
                        <Upload className="w-4 h-4 mr-1" />
                        File selected: {paymentProof.name}
                      </div>
                    )}
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <p className="text-sm text-amber-800">
                      <strong>Important:</strong> Your deposit will be reviewed by our admin team. 
                      Funds will be added to your balance once the payment is verified and approved.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={depositMutation.isPending}
                    data-testid="button-submit-deposit"
                  >
                    {depositMutation.isPending ? "Submitting..." : "Submit Deposit"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
