import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { getErrorMessage } from "@/lib/errorMessages";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Sidebar from "@/components/sidebar";
import { Check, Crown, Upload } from "lucide-react";

export default function Subscriptions() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<string>('');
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

  const { data: plans } = useQuery<any[]>({
    queryKey: ["/api/subscription-plans"],
    retry: false,
  });

  const subscribeMutation = useMutation({
    mutationFn: async ({ plan, file }: { plan: string; file: File | null }) => {
      const formData = new FormData();
      formData.append('plan', plan);
      if (file) {
        formData.append('paymentProof', file);
      }

      const response = await fetch('/api/subscribe', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`${response.status}: ${text}`);
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Subscription payment submitted for approval!",
      });
      setSelectedPlan('');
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

  const handleSubscribe = (planId: string) => {
    if (!paymentProof) {
      toast({
        title: "Error",
        description: "Please upload payment proof",
        variant: "destructive",
      });
      return;
    }

    subscribeMutation.mutate({ plan: planId, file: paymentProof });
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
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Investment Plans</h1>
              <p className="text-slate-600">Choose an investment plan - Earn 5% daily with 150% total return</p>
            </div>

            {/* Bank Details */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Payment Instructions</h3>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <p className="text-sm text-slate-600 mb-2">Send payment to:</p>
                  <div className="space-y-1 font-mono text-sm">
                    <p><strong>Bank:</strong> {paymentSettings?.bankName || 'Easypaisa'}</p>
                    <p><strong>Account Title:</strong> {paymentSettings?.accountTitle || 'Shahzaib Pervaiz'}</p>
                    <p><strong>Account/Phone:</strong> {paymentSettings?.accountNumber || '03418343506'}</p>
                    <p><strong>WhatsApp:</strong> 03418343506</p>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">
                    After payment, upload proof below and select your plan.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Upload Payment Proof */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Upload Payment Proof</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="payment-proof">Payment Screenshot or Receipt</Label>
                    <Input
                      id="payment-proof"
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      className="mt-1"
                      data-testid="input-payment-proof"
                    />
                  </div>
                  {paymentProof && (
                    <div className="text-sm text-green-600">
                      ✓ File selected: {paymentProof.name}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Investment Plans */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {plans?.map((plan: any) => (
                <Card key={plan.id} className={`${plan.popular ? 'border-2 border-primary relative' : ''}`}>
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <span className="bg-primary text-white px-4 py-1 rounded-full text-sm font-semibold">Popular</span>
                    </div>
                  )}
                  <CardContent className="p-8">
                    <div className="text-center">
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">{plan.name}</h3>
                      <div className="mb-6">
                        <div className="text-3xl font-bold text-primary">
                          PKR {plan.price.toLocaleString()}
                        </div>
                        <div className="text-sm text-slate-600 mt-2">
                          <div>Daily: PKR {plan.dailyBonus?.toLocaleString() || 'N/A'}</div>
                          <div>Total: PKR {plan.totalReturn?.toLocaleString() || 'N/A'}</div>
                        </div>
                      </div>
                      <ul className="space-y-4 mb-8 text-left">
                        {plan.features.map((feature: string, index: number) => (
                          <li key={index} className="flex items-center">
                            <Check className="text-green-500 mr-3 w-4 h-4" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <Button 
                        className={`w-full ${plan.id === 'premium' ? 'bg-gradient-to-r from-primary to-indigo-600 hover:from-blue-700 hover:to-indigo-700' : ''}`}
                        variant={plan.id === 'basic' ? 'outline' : 'default'}
                        onClick={() => handleSubscribe(plan.id)}
                        disabled={subscribeMutation.isPending || !paymentProof}
                        data-testid={`button-subscribe-${plan.id}`}
                      >
                        {subscribeMutation.isPending ? (
                          "Processing..."
                        ) : user.subscriptionPlan === plan.id ? (
                          "Current Plan"
                        ) : (
                          `Choose ${plan.name}`
                        )}
                      </Button>
                      {user.subscriptionPlan === plan.id && (
                        <div className="mt-2 text-sm text-green-600 flex items-center justify-center">
                          <Crown className="w-4 h-4 mr-1" />
                          Active
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
