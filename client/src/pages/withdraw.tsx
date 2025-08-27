import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { getErrorMessage } from "@/lib/errorMessages";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Sidebar from "@/components/sidebar";
import { DollarSign, University, AlertCircle } from "lucide-react";

export default function Withdraw() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountName: '',
    accountNumber: '',
    routingNumber: '',
    swiftCode: '',
    additionalInfo: ''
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

  const withdrawMutation = useMutation({
    mutationFn: async ({ amount, bankDetails }: { 
      amount: string; 
      bankDetails: any;
    }) => {
      await apiRequest("POST", "/api/withdraw", { amount, bankDetails });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Withdrawal request submitted successfully!",
      });
      setAmount('');
      setBankDetails({
        bankName: '',
        accountName: '',
        accountNumber: '',
        routingNumber: '',
        swiftCode: '',
        additionalInfo: ''
      });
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

  const handleInputChange = (field: string, value: string) => {
    setBankDetails(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const withdrawAmount = parseFloat(amount);
    const userBalance = parseFloat(user?.balance || '0');

    if (!amount || withdrawAmount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (withdrawAmount < 15) {
      toast({
        title: "Error",
        description: "Minimum withdrawal amount is $15",
        variant: "destructive",
      });
      return;
    }

    if (withdrawAmount > userBalance) {
      toast({
        title: "Error",
        description: "Insufficient balance",
        variant: "destructive",
      });
      return;
    }

    if (!bankDetails.bankName || !bankDetails.accountName || !bankDetails.accountNumber) {
      toast({
        title: "Error",
        description: "Please fill in all required bank details",
        variant: "destructive",
      });
      return;
    }

    withdrawMutation.mutate({ amount, bankDetails });
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  const userBalance = parseFloat(user.balance || '0');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <Sidebar />
        
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Withdraw Funds</h1>
              <p className="text-slate-600">Request a withdrawal from your account balance</p>
            </div>

            {/* Balance Display */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Available Balance</p>
                    <p className="text-3xl font-bold text-slate-900" data-testid="text-available-balance">
                      ${userBalance.toFixed(2)}
                    </p>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-full">
                    <DollarSign className="text-primary text-xl" />
                  </div>
                </div>
                <div className="mt-4 text-sm text-slate-600">
                  <p>Minimum withdrawal: $15.00</p>
                  <p>Processing time: 1-3 business days</p>
                </div>
              </CardContent>
            </Card>

            {/* Withdrawal Form */}
            <Card>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="amount">Withdrawal Amount ($)</Label>
                    <div className="relative mt-1">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                      <Input
                        id="amount"
                        type="number"
                        min="15"
                        max={userBalance}
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="15.00"
                        className="pl-10"
                        required
                        data-testid="input-amount"
                      />
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      Minimum: $15.00 | Maximum: ${userBalance.toFixed(2)}
                    </p>
                  </div>

                  <div className="border-t pt-6">
                    <div className="flex items-center mb-4">
                      <University className="mr-2 h-5 w-5 text-primary" />
                      <h3 className="text-lg font-semibold text-slate-900">Bank Details</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <Label htmlFor="bankName">Bank Name *</Label>
                        <Input
                          id="bankName"
                          value={bankDetails.bankName}
                          onChange={(e) => handleInputChange('bankName', e.target.value)}
                          placeholder="Enter bank name"
                          className="mt-1"
                          required
                          data-testid="input-bank-name"
                        />
                      </div>

                      <div className="col-span-2">
                        <Label htmlFor="accountName">Account Name *</Label>
                        <Input
                          id="accountName"
                          value={bankDetails.accountName}
                          onChange={(e) => handleInputChange('accountName', e.target.value)}
                          placeholder="Enter account holder name"
                          className="mt-1"
                          required
                          data-testid="input-account-name"
                        />
                      </div>

                      <div>
                        <Label htmlFor="accountNumber">Account Number *</Label>
                        <Input
                          id="accountNumber"
                          value={bankDetails.accountNumber}
                          onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                          placeholder="Enter account number"
                          className="mt-1"
                          required
                          data-testid="input-account-number"
                        />
                      </div>

                      <div>
                        <Label htmlFor="routingNumber">Routing Number</Label>
                        <Input
                          id="routingNumber"
                          value={bankDetails.routingNumber}
                          onChange={(e) => handleInputChange('routingNumber', e.target.value)}
                          placeholder="Enter routing number"
                          className="mt-1"
                          data-testid="input-routing-number"
                        />
                      </div>

                      <div className="col-span-2">
                        <Label htmlFor="swiftCode">SWIFT Code (for international transfers)</Label>
                        <Input
                          id="swiftCode"
                          value={bankDetails.swiftCode}
                          onChange={(e) => handleInputChange('swiftCode', e.target.value)}
                          placeholder="Enter SWIFT code"
                          className="mt-1"
                          data-testid="input-swift-code"
                        />
                      </div>

                      <div className="col-span-2">
                        <Label htmlFor="additionalInfo">Additional Information</Label>
                        <Textarea
                          id="additionalInfo"
                          value={bankDetails.additionalInfo}
                          onChange={(e) => handleInputChange('additionalInfo', e.target.value)}
                          placeholder="Any additional information or special instructions"
                          className="mt-1"
                          rows={3}
                          data-testid="input-additional-info"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex">
                      <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-red-800">
                          <strong>Important:</strong> Withdrawal requests are processed manually. 
                          Please ensure all bank details are correct. Once submitted, the amount will be 
                          temporarily deducted from your balance pending approval.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={withdrawMutation.isPending || userBalance < 15}
                    data-testid="button-submit-withdrawal"
                  >
                    {withdrawMutation.isPending ? "Submitting..." : "Submit Withdrawal Request"}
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
