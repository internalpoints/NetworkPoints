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
import { Clock, Check, X, Eye, DollarSign, User } from "lucide-react";

export default function AdminDeposits() {
  const { toast } = useToast();
  const { isAdminAuthenticated, isLoading } = useAdminAuth();
  const queryClient = useQueryClient();
  const [selectedDeposit, setSelectedDeposit] = useState<any>(null);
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

  const { data: deposits, isLoading: loadingDeposits } = useQuery<Transaction[]>({
    queryKey: ["/api/admin/deposits"],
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
        description: "Deposit approved successfully!",
      });
      setShowDetailsDialog(false);
      setSelectedDeposit(null);
      setAdminNotes('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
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
        description: error.message || "Failed to approve deposit",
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
        description: "Deposit rejected successfully!",
      });
      setShowDetailsDialog(false);
      setSelectedDeposit(null);
      setAdminNotes('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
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
        description: error.message || "Failed to reject deposit",
        variant: "destructive",
      });
    },
  });

  const handleViewDetails = (deposit: any) => {
    setSelectedDeposit(deposit);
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
            <h1 className="text-3xl font-bold text-slate-900">Deposit Management</h1>
            <p className="text-slate-600 mt-1">Review and approve pending deposits</p>
          </div>

          {/* Deposits Grid */}
          <div className="grid gap-6">
            {loadingDeposits ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : deposits && deposits.length > 0 ? (
              deposits.map((deposit: any) => (
                <Card key={deposit.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="bg-amber-500/10 p-3 rounded-full">
                          <DollarSign className="text-amber-500 text-lg" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900" data-testid={`text-deposit-amount-${deposit.id}`}>
                            ${parseFloat(deposit.amount).toFixed(2)}
                          </h3>
                          <p className="text-sm text-slate-600">
                            User ID: {deposit.userId}
                          </p>
                          <p className="text-sm text-slate-600">
                            {new Date(deposit.createdAt).toLocaleDateString()} at {new Date(deposit.createdAt).toLocaleTimeString()}
                          </p>
                          {deposit.description && (
                            <p className="text-sm text-slate-600 mt-1">
                              {deposit.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm font-medium">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Pending
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(deposit)}
                          data-testid={`button-view-deposit-${deposit.id}`}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View Details
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleApprove(deposit.id)}
                          disabled={approveMutation.isPending}
                          className="bg-green-500 hover:bg-green-600"
                          data-testid={`button-approve-deposit-${deposit.id}`}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleReject(deposit.id)}
                          disabled={rejectMutation.isPending}
                          data-testid={`button-reject-deposit-${deposit.id}`}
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
                  <Clock className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">No Pending Deposits</h3>
                  <p className="text-slate-600">All deposits have been processed.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Details Dialog */}
          <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Deposit Details</DialogTitle>
              </DialogHeader>
              {selectedDeposit && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Transaction Details</h4>
                      <div className="space-y-1 text-sm">
                        <p><span className="font-medium">Amount:</span> ${parseFloat(selectedDeposit.amount).toFixed(2)}</p>
                        <p><span className="font-medium">User ID:</span> {selectedDeposit.userId}</p>
                        <p><span className="font-medium">Date:</span> {new Date(selectedDeposit.createdAt).toLocaleString()}</p>
                        <p><span className="font-medium">Status:</span> {selectedDeposit.status}</p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Description</h4>
                      <p className="text-sm text-slate-600">
                        {selectedDeposit.description || 'No description provided'}
                      </p>
                    </div>
                  </div>

                  {selectedDeposit.paymentProofUrl && (
                    <div>
                      <h4 className="font-semibold text-slate-900 mb-2">Payment Proof</h4>
                      <div className="bg-slate-100 p-4 rounded-lg">
                        <p className="text-sm text-slate-600 mb-2">Payment proof uploaded:</p>
                        <p className="text-sm font-mono">{selectedDeposit.paymentProofUrl}</p>
                        {/* TODO: Display actual image/file preview */}
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Admin Notes</h4>
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add notes about this deposit..."
                      rows={3}
                      data-testid="textarea-admin-notes"
                    />
                  </div>

                  <div className="flex space-x-2 pt-4">
                    <Button
                      onClick={() => handleApprove(selectedDeposit.id, adminNotes)}
                      disabled={approveMutation.isPending}
                      className="flex-1 bg-green-500 hover:bg-green-600"
                      data-testid="button-approve-with-notes"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      {approveMutation.isPending ? "Approving..." : "Approve Deposit"}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => handleReject(selectedDeposit.id, adminNotes)}
                      disabled={rejectMutation.isPending}
                      className="flex-1"
                      data-testid="button-reject-with-notes"
                    >
                      <X className="w-4 h-4 mr-2" />
                      {rejectMutation.isPending ? "Rejecting..." : "Reject Deposit"}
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
