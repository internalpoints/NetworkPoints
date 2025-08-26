import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AdminSidebar from "@/components/admin-sidebar";
import { Clock, Check, X, Eye, University, DollarSign, AlertTriangle } from "lucide-react";

export default function AdminWithdrawals() {
  const { toast } = useToast();
  const { isAdminAuthenticated, isLoading } = useAdminAuth();
  const queryClient = useQueryClient();
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<any>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');

  // Redirect to home if not authenticated as admin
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

  const { data: withdrawals, isLoading: loadingWithdrawals } = useQuery<Transaction[]>({
    queryKey: ["/api/admin/withdrawals"],
    retry: false,
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  const approveMutation = useMutation({
    mutationFn: async ({ transactionId, notes }: { transactionId: string; notes?: string }) => {
      await apiRequest("POST", `/api/admin/approve-transaction/${transactionId}`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Withdrawal approved successfully!",
      });
      setShowDetailsDialog(false);
      setSelectedWithdrawal(null);
      setAdminNotes('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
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
        description: error.message || "Failed to approve withdrawal",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ transactionId, notes }: { transactionId: string; notes?: string }) => {
      await apiRequest("POST", `/api/admin/reject-transaction/${transactionId}`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Withdrawal rejected successfully!",
      });
      setShowDetailsDialog(false);
      setSelectedWithdrawal(null);
      setAdminNotes('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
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
        description: error.message || "Failed to reject withdrawal",
        variant: "destructive",
      });
    },
  });

  const handleViewDetails = (withdrawal: any) => {
    setSelectedWithdrawal(withdrawal);
    setShowDetailsDialog(true);
  };

  const handleApprove = (transactionId: string, notes?: string) => {
    approveMutation.mutate({ transactionId, notes });
  };

  const handleReject = (transactionId: string, notes?: string) => {
    rejectMutation.mutate({ transactionId, notes });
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
            <h1 className="text-3xl font-bold text-slate-900">Withdrawal Management</h1>
            <p className="text-slate-600 mt-1">Review and process pending withdrawals</p>
          </div>

          {/* Withdrawals Grid */}
          <div className="grid gap-6">
            {loadingWithdrawals ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : withdrawals && withdrawals.length > 0 ? (
              withdrawals.map((withdrawal: any) => (
                <Card key={withdrawal.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="bg-red-500/10 p-3 rounded-full">
                          <University className="text-red-500 text-lg" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900" data-testid={`text-withdrawal-amount-${withdrawal.id}`}>
                            ${parseFloat(withdrawal.amount).toFixed(2)}
                          </h3>
                          <p className="text-sm text-slate-600">
                            User ID: {withdrawal.userId}
                          </p>
                          <p className="text-sm text-slate-600">
                            {new Date(withdrawal.createdAt).toLocaleDateString()} at {new Date(withdrawal.createdAt).toLocaleTimeString()}
                          </p>
                          {withdrawal.bankDetails?.bankName && (
                            <p className="text-sm text-slate-600 mt-1">
                              Bank: {withdrawal.bankDetails.bankName}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                          <AlertTriangle className="w-3 h-3 inline mr-1" />
                          Pending
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(withdrawal)}
                          data-testid={`button-view-withdrawal-${withdrawal.id}`}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Details
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleApprove(withdrawal.id)}
                          disabled={approveMutation.isPending}
                          className="bg-green-500 hover:bg-green-600"
                          data-testid={`button-approve-withdrawal-${withdrawal.id}`}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleReject(withdrawal.id)}
                          disabled={rejectMutation.isPending}
                          data-testid={`button-reject-withdrawal-${withdrawal.id}`}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <University className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">No Pending Withdrawals</h3>
                  <p className="text-slate-600">All withdrawal requests have been processed.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Details Dialog */}
          <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Withdrawal Details</DialogTitle>
              </DialogHeader>
              {selectedWithdrawal && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Transaction Details</h4>
                      <div className="space-y-1 text-sm">
                        <p><span className="font-medium">Amount:</span> ${parseFloat(selectedWithdrawal.amount).toFixed(2)}</p>
                        <p><span className="font-medium">User ID:</span> {selectedWithdrawal.userId}</p>
                        <p><span className="font-medium">Date:</span> {new Date(selectedWithdrawal.createdAt).toLocaleString()}</p>
                        <p><span className="font-medium">Status:</span> {selectedWithdrawal.status}</p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Description</h4>
                      <p className="text-sm text-slate-600">
                        {selectedWithdrawal.description || 'No description provided'}
                      </p>
                    </div>
                  </div>

                  {selectedWithdrawal.bankDetails && (
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Bank Details</h4>
                      <div className="bg-slate-100 p-4 rounded-lg space-y-2 text-sm">
                        {selectedWithdrawal.bankDetails.bankName && (
                          <p><span className="font-medium">Bank Name:</span> {selectedWithdrawal.bankDetails.bankName}</p>
                        )}
                        {selectedWithdrawal.bankDetails.accountName && (
                          <p><span className="font-medium">Account Name:</span> {selectedWithdrawal.bankDetails.accountName}</p>
                        )}
                        {selectedWithdrawal.bankDetails.accountNumber && (
                          <p><span className="font-medium">Account Number:</span> {selectedWithdrawal.bankDetails.accountNumber}</p>
                        )}
                        {selectedWithdrawal.bankDetails.routingNumber && (
                          <p><span className="font-medium">Routing Number:</span> {selectedWithdrawal.bankDetails.routingNumber}</p>
                        )}
                        {selectedWithdrawal.bankDetails.swiftCode && (
                          <p><span className="font-medium">SWIFT Code:</span> {selectedWithdrawal.bankDetails.swiftCode}</p>
                        )}
                        {selectedWithdrawal.bankDetails.additionalInfo && (
                          <p><span className="font-medium">Additional Info:</span> {selectedWithdrawal.bankDetails.additionalInfo}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Admin Notes</h4>
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add notes about this withdrawal..."
                      rows={3}
                      data-testid="textarea-admin-notes"
                    />
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex">
                      <AlertTriangle className="w-5 h-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-amber-800">
                          <strong>Important:</strong> Before approving, ensure you have sent the payment to the provided bank details. 
                          Once approved, this action cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-4">
                    <Button
                      onClick={() => handleApprove(selectedWithdrawal.id, adminNotes)}
                      disabled={approveMutation.isPending}
                      className="flex-1 bg-green-500 hover:bg-green-600"
                      data-testid="button-approve-with-notes"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      {approveMutation.isPending ? "Approving..." : "Approve (Payment Sent)"}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => handleReject(selectedWithdrawal.id, adminNotes)}
                      disabled={rejectMutation.isPending}
                      className="flex-1"
                      data-testid="button-reject-with-notes"
                    >
                      <X className="w-4 h-4 mr-2" />
                      {rejectMutation.isPending ? "Rejecting..." : "Reject Withdrawal"}
                    </Button>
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
