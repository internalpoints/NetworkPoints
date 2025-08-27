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
        
        <div className="flex-1 p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900" data-testid="text-welcome">
                Welcome back, {user.username}!
              </h1>
              <p className="text-slate-600 mt-1">Here's your earning summary today</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                onClick={() => dailyLoginMutation.mutate()}
                disabled={dailyLoginMutation.isPending}
                className="bg-green-500 hover:bg-green-600"
                data-testid="button-daily-bonus"
              >
                <Gift className="mr-2 h-4 w-4" />
                {dailyLoginMutation.isPending ? "Claiming..." : "Claim Daily Bonus"}
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Balance</p>
                    <p className="text-3xl font-bold text-slate-900" data-testid="text-balance">
                      ${parseFloat(user.balance || '0').toFixed(2)}
                    </p>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-full">
                    <Wallet className="text-primary text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Subscription</p>
                    <p className="text-2xl font-bold text-slate-900 capitalize" data-testid="text-subscription">
                      {user.subscriptionPlan || 'None'}
                    </p>
                  </div>
                  <div className="bg-green-500/10 p-3 rounded-full">
                    <Crown className="text-green-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Referrals</p>
                    <p className="text-3xl font-bold text-slate-900" data-testid="text-referrals">0</p>
                  </div>
                  <div className="bg-amber-500/10 p-3 rounded-full">
                    <Users className="text-amber-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Login Streak</p>
                    <p className="text-3xl font-bold text-slate-900" data-testid="text-streak">
                      {user.loginStreak || 0} days
                    </p>
                  </div>
                  <div className="bg-red-500/10 p-3 rounded-full">
                    <Flame className="text-red-500 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Referral Code Section */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Your Referral Code</h3>
              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <div className="bg-slate-100 border border-slate-300 rounded-lg px-4 py-3 font-mono text-lg">
                    <span data-testid="text-referral-code">{user.referralCode}</span>
                  </div>
                </div>
                <Button 
                  onClick={copyReferralCode}
                  data-testid="button-copy-referral"
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy
                </Button>
                <Button 
                  variant="outline"
                  onClick={shareReferralCode}
                  data-testid="button-share-referral"
                >
                  <Share className="mr-2 h-4 w-4" />
                  Share
                </Button>
              </div>
              <p className="text-sm text-slate-600 mt-3">
                Share this code with friends to earn 30% commission on their subscriptions!
              </p>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardContent className="p-0">
              <div className="p-6 border-b border-slate-200">
                <h3 className="text-lg font-semibold text-slate-900">Recent Activity</h3>
              </div>
              <div className="p-6">
                {loadingActivity ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  </div>
                ) : recentActivity && recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {recentActivity.map((activity: any, index: number) => (
                      <div key={activity.id || index} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0">
                        <div className="flex items-center">
                          <div className="bg-green-500/10 p-2 rounded-full mr-4">
                            <Plus className="text-green-500 w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{activity.description}</p>
                            <p className="text-sm text-slate-600">
                              {new Date(activity.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-green-500">+${parseFloat(activity.amount).toFixed(2)}</p>
                          <p className="text-sm text-slate-600">
                            {new Date(activity.createdAt).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-slate-600">No recent activity</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
