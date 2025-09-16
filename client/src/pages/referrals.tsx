import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Referral } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/sidebar";
import { Users, Share, Copy, DollarSign, Trophy } from "lucide-react";

export default function Referrals() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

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

  const { data: referralData, isLoading: loadingReferrals } = useQuery<{
    completed: Referral[];
    pending: any[];
    totalCount: number;
    pendingCount: number;
  }>({
    queryKey: ["/api/referrals"],
    retry: false,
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
    } else {
      // Fallback for browsers that don't support native sharing
      const text = `Join EarnFlow and start earning! Use my referral code: ${user?.referralCode}\n${window.location.origin}`;
      navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Referral link copied to clipboard",
      });
    }
  };

  const generateReferralLink = () => {
    return `${window.location.origin}?ref=${user?.referralCode}`;
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  const referrals = referralData?.completed || [];
  const pendingReferrals = referralData?.pending || [];
  const totalReferrals = referralData?.totalCount || 0;
  const totalPending = referralData?.pendingCount || 0;
  const totalCommissions = referrals?.reduce((sum: number, ref: any) => sum + parseFloat(ref.commissionAmount || '0'), 0) || 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <Sidebar />
        
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Referral Program</h1>
              <p className="text-slate-600">Earn 30% commission on every successful referral</p>
            </div>

            {/* Stats Cards */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Completed Referrals</p>
                      <p className="text-3xl font-bold text-slate-900" data-testid="text-total-referrals">
                        {totalReferrals}
                      </p>
                      {totalPending > 0 && (
                        <p className="text-xs text-amber-600 mt-1">
                          {totalPending} pending subscription{totalPending !== 1 ? 's' : ''}
                        </p>
                      )}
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
                      <p className="text-sm text-slate-600 mb-1">Total Commissions</p>
                      <p className="text-3xl font-bold text-green-500" data-testid="text-total-commissions">
                        PKR {totalCommissions.toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-green-500/10 p-3 rounded-full">
                      <span className="text-green-500 text-lg font-bold">PKR</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Commission Rate</p>
                      <p className="text-3xl font-bold text-amber-500">30%</p>
                    </div>
                    <div className="bg-amber-500/10 p-3 rounded-full">
                      <Trophy className="text-amber-500 text-xl" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Referral Code Section */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Your Referral Code</h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-slate-700 mb-1">Referral Code</label>
                      <div className="bg-slate-100 border border-slate-300 rounded-lg px-4 py-3 font-mono text-lg">
                        <span data-testid="text-referral-code">{user.referralCode}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        onClick={copyReferralCode}
                        data-testid="button-copy-referral-code"
                      >
                        <Copy className="mr-2 h-4 w-4" />
                        Copy
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={shareReferralCode}
                        data-testid="button-share-referral-code"
                      >
                        <Share className="mr-2 h-4 w-4" />
                        Share
                      </Button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Referral Link</label>
                    <div className="bg-slate-100 border border-slate-300 rounded-lg px-4 py-3 text-sm text-slate-600">
                      <span data-testid="text-referral-link">{generateReferralLink()}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* How It Works */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">How It Works</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-primary font-bold text-lg">1</span>
                    </div>
                    <h4 className="font-semibold text-slate-900 mb-2">Share Your Code</h4>
                    <p className="text-sm text-slate-600">Share your unique referral code with friends and family</p>
                  </div>
                  <div className="text-center">
                    <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-primary font-bold text-lg">2</span>
                    </div>
                    <h4 className="font-semibold text-slate-900 mb-2">They Subscribe</h4>
                    <p className="text-sm text-slate-600">When they use your code and purchase a subscription</p>
                    <p className="text-xs text-amber-600 mt-1">Commissions are paid after subscription approval</p>
                  </div>
                  <div className="text-center">
                    <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-primary font-bold text-lg">3</span>
                    </div>
                    <h4 className="font-semibold text-slate-900 mb-2">You Earn 30%</h4>
                    <p className="text-sm text-slate-600">Receive 30% commission instantly in your balance</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Important Notice */}
            {totalPending > 0 && (
              <Card className="mb-8 border-amber-200 bg-amber-50">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-amber-800 mb-2">Pending Referrals</h3>
                  <p className="text-sm text-amber-700 mb-4">
                    You have {totalPending} user{totalPending !== 1 ? 's' : ''} who signed up with your referral code but haven't purchased a subscription yet. 
                    You'll earn your 30% commission once they complete their subscription purchase and it's approved.
                  </p>
                  <div className="space-y-2">
                    {pendingReferrals.map((user: any) => (
                      <div key={user.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-amber-200">
                        <div>
                          <span className="font-medium text-slate-900">{user.username}</span>
                          <span className="text-sm text-slate-500 ml-2">
                            Signed up {new Date(user.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
                          Pending Subscription
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Referral History */}
            <Card>
              <CardContent className="p-0">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-900">Completed Referrals</h3>
                  <p className="text-sm text-slate-600 mt-1">Users who have subscribed using your referral code</p>
                </div>
                <div className="p-6">
                  {loadingReferrals ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    </div>
                  ) : referrals && referrals.length > 0 ? (
                    <div className="space-y-4">
                      {referrals.map((referral: any, index: number) => (
                        <div key={referral.id || index} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0">
                          <div className="flex items-center">
                            <div className="bg-green-500/10 p-2 rounded-full mr-4">
                              <Users className="text-green-500 w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">
                                Referral Commission
                              </p>
                              <p className="text-sm text-slate-600">
                                {new Date(referral.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-green-500">
                              +${parseFloat(referral.commissionAmount).toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-600">
                              {referral.commissionPaid ? 'Paid' : 'Pending'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                      <p className="text-slate-600 mb-2">No referrals yet</p>
                      <p className="text-sm text-slate-500">Start sharing your referral code to earn commissions!</p>
                    </div>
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
