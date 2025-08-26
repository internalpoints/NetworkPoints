import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChartLine, Users, Calendar, Crown, Check } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <ChartLine className="text-primary text-2xl mr-2" />
                <span className="font-bold text-xl text-slate-900">EarnFlow</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={handleLogin}
                data-testid="button-login"
              >
                Login
              </Button>
              <Button 
                onClick={handleLogin}
                data-testid="button-register"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-100"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Earn More with
              <span className="text-primary"> Smart Subscriptions</span>
            </h1>
            <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
              Join our platform and earn through referrals, daily rewards, and subscription benefits. 
              Start your journey to financial freedom today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="px-8 py-4 text-lg"
                onClick={handleLogin}
                data-testid="button-get-started"
              >
                Get Started Free
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="px-8 py-4 text-lg"
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Multiple Ways to Earn</h2>
            <p className="text-lg text-slate-600">Maximize your earnings through our comprehensive reward system</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="text-primary text-2xl" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-4">Referral Rewards</h3>
              <p className="text-slate-600">Earn 30% commission on every successful referral. Build your network and watch your earnings grow.</p>
            </div>
            <div className="text-center p-6">
              <div className="bg-green-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Calendar className="text-green-500 text-2xl" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-4">Daily Login Bonus</h3>
              <p className="text-slate-600">Consistent daily logins add up. Earn points that accumulate to $10 over 30 days of activity.</p>
            </div>
            <div className="text-center p-6">
              <div className="bg-amber-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Crown className="text-amber-500 text-2xl" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-4">Subscription Benefits</h3>
              <p className="text-slate-600">Higher subscription tiers unlock better earning potential and exclusive rewards.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Choose Your Plan</h2>
            <p className="text-lg text-slate-600">Select the subscription that fits your earning goals</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardContent className="p-8">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Basic</h3>
                  <div className="text-4xl font-bold text-primary mb-6">$10<span className="text-lg text-slate-600 font-normal">/month</span></div>
                  <ul className="space-y-4 mb-8 text-left">
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Daily login rewards</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Referral commissions</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Basic support</li>
                  </ul>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={handleLogin}
                    data-testid="button-choose-basic"
                  >
                    Choose Basic
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card className="border-2 border-primary relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-primary text-white px-4 py-1 rounded-full text-sm font-semibold">Popular</span>
              </div>
              <CardContent className="p-8">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Standard</h3>
                  <div className="text-4xl font-bold text-primary mb-6">$25<span className="text-lg text-slate-600 font-normal">/month</span></div>
                  <ul className="space-y-4 mb-8 text-left">
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Enhanced daily rewards</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Higher referral rates</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Priority support</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Bonus point multipliers</li>
                  </ul>
                  <Button 
                    className="w-full"
                    onClick={handleLogin}
                    data-testid="button-choose-standard"
                  >
                    Choose Standard
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-8">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Premium</h3>
                  <div className="text-4xl font-bold text-primary mb-6">$100<span className="text-lg text-slate-600 font-normal">/month</span></div>
                  <ul className="space-y-4 mb-8 text-left">
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Maximum daily rewards</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Highest referral rates</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />VIP support</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Exclusive bonuses</li>
                    <li className="flex items-center"><Check className="text-green-500 mr-3 w-4 h-4" />Early access features</li>
                  </ul>
                  <Button 
                    className="w-full bg-gradient-to-r from-primary to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    onClick={handleLogin}
                    data-testid="button-choose-premium"
                  >
                    Choose Premium
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
