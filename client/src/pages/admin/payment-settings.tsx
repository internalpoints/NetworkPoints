import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import AdminSidebar from "@/components/admin-sidebar";
import { Settings, Save, AlertCircle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

interface PaymentSettings {
  id?: string;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  additionalInfo?: string;
}

export default function AdminPaymentSettings() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [, navigate] = useLocation();
  const [settings, setSettings] = useState<PaymentSettings>({
    bankName: "Easypaisa",
    accountTitle: "Shahzaib Pervaiz",
    accountNumber: "03418343506",
    additionalInfo: "",
  });

  // Redirect to home if not authenticated or not admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== "admin")) {
      navigate("/");
    }
  }, [isAuthenticated, isLoading, user, navigate]);

  // Fetch current payment settings
  const { data: currentSettings, isLoading: loadingSettings } =
    useQuery<PaymentSettings>({
      queryKey: ["/api/admin/payment-settings"],
      enabled: isAuthenticated && user?.role === "admin",
    });

  // Update local state when settings are fetched
  useEffect(() => {
    if (currentSettings) {
      setSettings(currentSettings);
    }
  }, [currentSettings]);

  // Save payment settings mutation
  const saveMutation = useMutation<void, Error, PaymentSettings>({
    mutationFn: async (data) => {
      const res = await fetch("/api/admin/payment-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        // optional: read error text for better message
        const msg = await res
          .text()
          .catch(() => "Failed to update payment settings");
        throw new Error(msg);
      }
      // return void (nothing) to satisfy Mutation<void,...>
      return;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Payment settings updated successfully",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/admin/payment-settings"],
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update payment settings",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(settings);
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <p>Access denied. Admin only.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <AdminSidebar />

        <div className="flex-1 p-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-900 mb-4">
                Payment Settings
              </h1>
              <p className="text-slate-600">
                Configure the payment account details shown to users for
                deposits and subscriptions
              </p>
            </div>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center mb-6">
                  <Settings className="mr-2 h-5 w-5 text-primary" />
                  <h2 className="text-lg font-semibold text-slate-900">
                    Payment Account Details
                  </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="bankName">Bank / Payment Provider</Label>
                      <Input
                        id="bankName"
                        type="text"
                        value={settings.bankName}
                        onChange={(e) =>
                          setSettings({ ...settings, bankName: e.target.value })
                        }
                        placeholder="e.g., Easypaisa"
                        className="mt-1"
                        required
                        data-testid="input-bank-name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="accountTitle">Account Title / Name</Label>
                      <Input
                        id="accountTitle"
                        type="text"
                        value={settings.accountTitle}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            accountTitle: e.target.value,
                          })
                        }
                        placeholder="e.g., Shahzaib Pervaiz"
                        className="mt-1"
                        required
                        data-testid="input-account-title"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="accountNumber">
                      Account / Phone Number
                    </Label>
                    <Input
                      id="accountNumber"
                      type="text"
                      value={settings.accountNumber}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          accountNumber: e.target.value,
                        })
                      }
                      placeholder="e.g., 03418343506"
                      className="mt-1"
                      required
                      data-testid="input-account-number"
                    />
                  </div>

                  <div>
                    <Label htmlFor="additionalInfo">
                      Additional Information (Optional)
                    </Label>
                    <Textarea
                      id="additionalInfo"
                      value={settings.additionalInfo || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          additionalInfo: e.target.value,
                        })
                      }
                      placeholder="Any additional payment instructions or information..."
                      className="mt-1"
                      rows={4}
                      data-testid="input-additional-info"
                    />
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex">
                      <AlertCircle className="w-5 h-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-amber-800">
                          <strong>Important:</strong> These details will be
                          displayed to users on the deposit and subscription
                          pages. Make sure the information is accurate and
                          up-to-date.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={saveMutation.isPending || loadingSettings}
                      data-testid="button-save-settings"
                    >
                      {saveMutation.isPending ? (
                        <>Saving...</>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Settings
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
