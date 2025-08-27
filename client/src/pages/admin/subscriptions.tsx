import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AdminSidebar from "@/components/admin-sidebar";
import { Shield, User, Calendar, Package, Check, X, Settings } from "lucide-react";

export default function AdminSubscriptions() {
  const { toast } = useToast();
  const { isAdminAuthenticated, isLoading } = useAdminAuth();
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showManageDialog, setShowManageDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>('');

  useEffect(() => {
    if (!isLoading && !isAdminAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Admin access required",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [isAdminAuthenticated, isLoading, toast]);

  const { data: users, isLoading: loadingUsers } = useQuery<any[]>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const { data: pendingSubscriptions } = useQuery<any[]>({
    queryKey: ["/api/admin/pending-subscriptions"],
    retry: false,
    refetchInterval: 5000,
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: async ({ userId, plan, action }: { userId: string; plan?: string; action: 'activate' | 'deactivate' }) => {
      await apiRequest("POST", `/api/admin/user-subscription/${userId}`, { plan, action });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Subscription updated successfully!",
      });
      setShowManageDialog(false);
      setSelectedUser(null);
      setSelectedPlan('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pending-subscriptions"] });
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
        description: error.message || "Failed to update subscription",
        variant: "destructive",
      });
    },
  });

  const handleManageSubscription = (user: any) => {
    setSelectedUser(user);
    setSelectedPlan(user.subscriptionPlan || '');
    setShowManageDialog(true);
  };

  const handleActivateSubscription = () => {
    if (!selectedPlan) {
      toast({
        title: "Error",
        description: "Please select a subscription plan",
        variant: "destructive",
      });
      return;
    }
    updateSubscriptionMutation.mutate({ 
      userId: selectedUser.id, 
      plan: selectedPlan, 
      action: 'activate' 
    });
  };

  const handleDeactivateSubscription = () => {
    updateSubscriptionMutation.mutate({ 
      userId: selectedUser.id, 
      action: 'deactivate' 
    });
  };

  if (isLoading || !isAdminAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <AdminSidebar />
        
        <div className="flex-1 p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Subscription Management</h1>
            <p className="text-slate-600 mt-1">Manage user subscriptions and pending requests</p>
          </div>

          {/* Pending Subscription Requests */}
          {pendingSubscriptions && pendingSubscriptions.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-4">Pending Subscription Requests</h2>
              <div className="grid gap-4">
                {pendingSubscriptions.map((sub: any) => (
                  <Card key={sub.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Package className="text-amber-500 text-2xl" />
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {sub.plan} Plan - ${sub.amount}
                            </h3>
                            <p className="text-sm text-slate-600">
                              User: {sub.username} (ID: {sub.userId})
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(sub.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-sm text-amber-600 font-medium">
                          Pending Approval
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Active Users Subscriptions */}
          <h2 className="text-xl font-semibold text-slate-900 mb-4">User Subscriptions</h2>
          <div className="grid gap-4">
            {loadingUsers ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : users && users.length > 0 ? (
              users.map((user: any) => (
                <Card key={user.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <User className="text-slate-500 text-xl" />
                        <div>
                          <h3 className="font-semibold text-slate-900" data-testid={`text-username-${user.id}`}>
                            {user.username}
                          </h3>
                          <p className="text-sm text-slate-600">
                            {user.email}
                          </p>
                          {user.subscriptionPlan ? (
                            <div className="mt-1">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <Check className="w-3 h-3 mr-1" />
                                {user.subscriptionPlan} Plan
                              </span>
                              {user.subscriptionExpiresAt && (
                                <span className="ml-2 text-xs text-slate-500">
                                  <Calendar className="w-3 h-3 inline mr-1" />
                                  Expires: {new Date(user.subscriptionExpiresAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 mt-1">
                              <X className="w-3 h-3 mr-1" />
                              No Active Subscription
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        onClick={() => handleManageSubscription(user)}
                        size="sm"
                        variant="outline"
                        data-testid={`button-manage-subscription-${user.id}`}
                      >
                        <Settings className="w-4 h-4 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <User className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">No Users Found</h3>
                  <p className="text-slate-600">No users to display.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Manage Subscription Dialog */}
          <Dialog open={showManageDialog} onOpenChange={setShowManageDialog}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Manage User Subscription</DialogTitle>
              </DialogHeader>
              {selectedUser && (
                <div className="space-y-4">
                  <div className="bg-slate-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-slate-900">User Details</h4>
                    <p className="text-sm text-slate-600 mt-1">
                      Username: {selectedUser.username}
                    </p>
                    <p className="text-sm text-slate-600">
                      Email: {selectedUser.email}
                    </p>
                    <p className="text-sm text-slate-600">
                      Current Plan: {selectedUser.subscriptionPlan || 'None'}
                    </p>
                    {selectedUser.subscriptionExpiresAt && (
                      <p className="text-sm text-slate-600">
                        Expires: {new Date(selectedUser.subscriptionExpiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-900">
                      Select Subscription Plan
                    </label>
                    <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                      <SelectTrigger data-testid="select-subscription-plan">
                        <SelectValue placeholder="Choose a plan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basic">Basic Plan ($10)</SelectItem>
                        <SelectItem value="standard">Standard Plan ($25)</SelectItem>
                        <SelectItem value="premium">Premium Plan ($100)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex space-x-2 pt-4">
                    <Button
                      onClick={handleActivateSubscription}
                      disabled={updateSubscriptionMutation.isPending || !selectedPlan}
                      className="flex-1 bg-green-500 hover:bg-green-600"
                      data-testid="button-activate-subscription"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      {updateSubscriptionMutation.isPending ? "Updating..." : "Activate/Update"}
                    </Button>
                    {selectedUser.subscriptionPlan && (
                      <Button
                        variant="destructive"
                        onClick={handleDeactivateSubscription}
                        disabled={updateSubscriptionMutation.isPending}
                        className="flex-1"
                        data-testid="button-deactivate-subscription"
                      >
                        <X className="w-4 h-4 mr-2" />
                        {updateSubscriptionMutation.isPending ? "Updating..." : "Deactivate"}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}