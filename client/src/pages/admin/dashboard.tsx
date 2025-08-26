import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Transaction } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import AdminSidebar from "@/components/admin-sidebar";
import { Users, Clock, AlertTriangle, DollarSign } from "lucide-react";

export default function AdminDashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  // Redirect to home if not authenticated or not admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      toast({
        title: "Unauthorized",
        description: "Admin access required",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  const { data: stats, isLoading: loadingStats } = useQuery<any>({
    queryKey: ["/api/admin/stats"],
    retry: false,
  });

  const { data: pendingDeposits } = useQuery<Transaction[]>({
    queryKey: ["/api/admin/deposits"],
    retry: false,
  });

  const { data: pendingWithdrawals } = useQuery<Transaction[]>({
    queryKey: ["/api/admin/withdrawals"],
    retry: false,
  });

  if (isLoading || !user || user.role !== 'admin') {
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
            <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-slate-600 mt-1">Manage users, deposits, and withdrawals</p>
          </div>

          {/* Admin Stats */}
          <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Total Users</p>
                    <p className="text-3xl font-bold text-slate-900" data-testid="text-total-users">
                      {loadingStats ? '...' : stats?.totalUsers || 0}
                    </p>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-full">
                    <Users className="text-primary text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Pending Deposits</p>
                    <p className="text-3xl font-bold text-amber-500" data-testid="text-pending-deposits">
                      {loadingStats ? '...' : stats?.pendingDeposits || 0}
                    </p>
                  </div>
                  <div className="bg-amber-500/10 p-3 rounded-full">
                    <Clock className="text-amber-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Pending Withdrawals</p>
                    <p className="text-3xl font-bold text-red-500" data-testid="text-pending-withdrawals">
                      {loadingStats ? '...' : stats?.pendingWithdrawals || 0}
                    </p>
                  </div>
                  <div className="bg-red-500/10 p-3 rounded-full">
                    <AlertTriangle className="text-red-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-green-500" data-testid="text-total-revenue">
                      {loadingStats ? '...' : `$${parseFloat(stats?.totalRevenue || '0').toFixed(2)}`}
                    </p>
                  </div>
                  <div className="bg-green-500/10 p-3 rounded-full">
                    <DollarSign className="text-green-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Recent Deposits */}
            <Card>
              <CardContent className="p-0">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-900">Recent Deposits</h3>
                </div>
                <div className="p-6">
                  {pendingDeposits && pendingDeposits.length > 0 ? (
                    <div className="space-y-4">
                      {pendingDeposits.slice(0, 5).map((deposit: any) => (
                        <div key={deposit.id} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900">
                              ${parseFloat(deposit.amount).toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-600">
                              {new Date(deposit.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-xs font-medium">
                            Pending
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-4">No pending deposits</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Withdrawals */}
            <Card>
              <CardContent className="p-0">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-900">Recent Withdrawals</h3>
                </div>
                <div className="p-6">
                  {pendingWithdrawals && pendingWithdrawals.length > 0 ? (
                    <div className="space-y-4">
                      {pendingWithdrawals.slice(0, 5).map((withdrawal: any) => (
                        <div key={withdrawal.id} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900">
                              ${parseFloat(withdrawal.amount).toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-600">
                              {new Date(withdrawal.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">
                            Pending
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-4">No pending withdrawals</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
