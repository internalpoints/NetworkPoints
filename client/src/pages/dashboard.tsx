import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { getErrorMessage } from "@/lib/errorMessages";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/sidebar";
import { Wallet, Crown, Users, Flame, Gift, Plus, Share, Copy } from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();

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

  const { data: recentActivity, isLoading: loadingActivity } = useQuery<Transaction[]>({
    queryKey: ["/api/recent-activity"],
    retry: false,
  });

  const dailyLoginMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/daily-login");
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Daily bonus claimed successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/recent-activity"] });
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

  const copyReferralCode = () => {
    if (user?.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
    }
  };

  const shareReferralCode = () => {
    if (user?.referralCode && navigator.share) {
      navigator.share({
        title: 'Join EarnFlow',
        text: `Use my referral code ${user.referralCode} to join EarnFlow and start earning!`,
        url: window.location.origin
      });
    }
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
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 lg:mb-8 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-12 lg:mt-0" data-testid="text-welcome">
                Welcome back, {user.username}!
              </h1>
              <p className="text-slate-600 mt-1 text-sm sm:text-base">Here's your earning summary today</p>
            </div>
            <div className="flex items-center">
              <Button 
                onClick={() => dailyLoginMutation.mutate()}
                disabled={dailyLoginMutation.isPending}
                className="bg-green-500 hover:bg-green-600 w-full sm:w-auto"
                data-testid="button-daily-bonus"
              >
                <Gift className="mr-2 h-4 w-4" />
                <span className="text-sm sm:text-base">{dailyLoginMutation.isPending ? "Claiming..." : "Claim Daily Bonus"}</span>
              </Button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6 lg:mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Wallet className="h-8 w-8 text-primary" />
                  <span className="text-xs text-slate-500 font-medium">Balance</span>
                </div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900">
                  PKR {parseFloat(user.balance || '0').toFixed(2)}
                </div>
                <p className="text-xs text-slate-500 mt-1" data-testid="text-balance">Current balance</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Crown className="h-8 w-8 text-amber-500" />
                  <span className="text-xs text-slate-500 font-medium">Subscription</span>
                </div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900">
                  {user.subscriptionPlan ? user.subscriptionPlan.charAt(0).toUpperCase() + user.subscriptionPlan.slice(1) : 'None'}
                </div>
                <p className="text-xs text-slate-500 mt-1" data-testid="text-subscription">
                  {user.subscriptionExpiresAt ? `Expires: ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}` : 'No active plan'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Users className="h-8 w-8 text-green-500" />
                  <span className="text-xs text-slate-500 font-medium">Referrals</span>
                </div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900">
                  {user.referralCount || 0}
                </div>
                <p className="text-xs text-slate-500 mt-1" data-testid="text-referrals">Total referrals</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Flame className="h-8 w-8 text-orange-500" />
                  <span className="text-xs text-slate-500 font-medium">Streak</span>
                </div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900">
                  {user.loginStreak || 0} days
                </div>
                <p className="text-xs text-slate-500 mt-1" data-testid="text-streak">Login streak</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 mb-4">Recent Activity</h2>
                {loadingActivity ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-12 bg-slate-200 rounded"></div>
                      </div>
                    ))}
                  </div>
                ) : recentActivity && recentActivity.length > 0 ? (
                  <div className="space-y-3">
                    {recentActivity.slice(0, 5).map((activity) => (
                      <div key={activity.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {activity.type === 'deposit' ? 'Deposit' : 
                             activity.type === 'withdrawal' ? 'Withdrawal' :
                             activity.type === 'daily_bonus' ? 'Daily Bonus' :
                             activity.type === 'referral' || activity.type === 'referral_commission' ? 'Referral Commission' : 
                             activity.type}
                          </p>
                          <p className="text-xs text-slate-500">
                            {activity.createdAt ? new Date(activity.createdAt).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`text-sm font-semibold ${
                            activity.type === 'withdrawal' ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {activity.type === 'withdrawal' ? '-' : '+'}${parseFloat(activity.amount).toFixed(2)}
                          </span>
                          <p className="text-xs text-slate-500 capitalize">{activity.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No recent activity</p>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4 lg:space-y-6">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button variant="outline" className="justify-start" asChild>
                      <a href="/deposit" data-testid="link-quick-deposit">
                        <Plus className="mr-2 h-4 w-4" />
                        Deposit
                      </a>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <a href="/withdraw" data-testid="link-quick-withdraw">
                        <Wallet className="mr-2 h-4 w-4" />
                        Withdraw
                      </a>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <a href="/subscriptions" data-testid="link-quick-subscriptions">
                        <Crown className="mr-2 h-4 w-4" />
                        Subscribe
                      </a>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <a href="/referrals" data-testid="link-quick-referrals">
                        <Users className="mr-2 h-4 w-4" />
                        Referrals
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900 mb-4">Referral Code</h2>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 p-4 bg-primary/10 rounded-lg border border-primary/20">
                    <div>
                      <p className="text-sm text-slate-600">Your referral code</p>
                      <p className="text-lg sm:text-xl font-bold text-primary" data-testid="text-referral-code">{user.referralCode}</p>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={copyReferralCode}
                        className="flex-1 sm:flex-initial"
                        data-testid="button-copy-referral"
                      >
                        <Copy className="h-4 w-4 sm:mr-1" />
                        <span className="hidden sm:inline">Copy</span>
                      </Button>
                      {navigator.share !== undefined && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={shareReferralCode}
                          className="flex-1 sm:flex-initial"
                          data-testid="button-share-referral"
                        >
                          <Share className="h-4 w-4 sm:mr-1" />
                          <span className="hidden sm:inline">Share</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}