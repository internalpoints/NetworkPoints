import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChartLine, Users, Calendar, Crown, Check, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { loginSchema, signupSchema } from "@shared/schema";
import { useLocation } from "wouter";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { loginMutation, registerMutation, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState("login");

  // Redirect if already authenticated
  if (isAuthenticated) {
    setLocation("/");
    return null;
  }

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const signupForm = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      referralCode: "",
    },
  });

  const onLogin = (data: any) => {
    loginMutation.mutate(data, {
      onSuccess: () => setLocation("/"),
    });
  };

  const onSignup = (data: any) => {
    registerMutation.mutate(data, {
      onSuccess: () => setLocation("/"),
    });
  };

  const handleAdminLogin = () => {
    loginMutation.mutate({ username: "admin", password: "admin5426" }, {
      onSuccess: () => setLocation("/"),
    });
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
                variant="outline" 
                onClick={handleAdminLogin}
                disabled={loginMutation.isPending}
                data-testid="button-admin-login"
                className="bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
              >
                {loginMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Only for Admins
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Left side - Auth Forms */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-slate-900 mb-2">Welcome to EarnFlow</h1>
              <p className="text-slate-600">Sign in to your account or create a new one</p>
            </div>

            <Card>
              <CardHeader>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login" data-testid="tab-login">Login</TabsTrigger>
                    <TabsTrigger value="signup" data-testid="tab-signup">Sign Up</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} className="w-full">
                  <TabsContent value="login">
                    <Form {...loginForm}>
                      <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                        <FormField
                          control={loginForm.control}
                          name="username"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Username</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter your username" {...field} data-testid="input-login-username" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={loginForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="Enter your password" {...field} data-testid="input-login-password" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          className="w-full" 
                          disabled={loginMutation.isPending}
                          data-testid="button-submit-login"
                        >
                          {loginMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Logging in...
                            </>
                          ) : (
                            "Login"
                          )}
                        </Button>
                      </form>
                    </Form>
                  </TabsContent>
                  <TabsContent value="signup">
                    <Form {...signupForm}>
                      <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                        <FormField
                          control={signupForm.control}
                          name="username"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Username</FormLabel>
                              <FormControl>
                                <Input placeholder="Choose a username" {...field} data-testid="input-signup-username" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={signupForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email (Optional)</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="Enter your email" {...field} data-testid="input-signup-email" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={signupForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="Create a password" {...field} data-testid="input-signup-password" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={signupForm.control}
                          name="referralCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Referral Code (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter referral code if you have one" {...field} data-testid="input-signup-referral" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          className="w-full" 
                          disabled={registerMutation.isPending}
                          data-testid="button-submit-signup"
                        >
                          {registerMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Creating account...
                            </>
                          ) : (
                            "Create Account"
                          )}
                        </Button>
                      </form>
                    </Form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right side - Hero Section */}
        <div className="flex-1 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-8">
          <div className="max-w-lg text-center">
            <h2 className="text-4xl font-bold text-slate-900 mb-6">
              Earn More with
              <span className="text-primary"> Smart Subscriptions</span>
            </h2>
            <p className="text-lg text-slate-600 mb-8">
              Join our platform and earn through referrals, daily rewards, and subscription benefits. 
              Start your journey to financial freedom today.
            </p>

            {/* Features */}
            <div className="space-y-6">
              <div className="flex items-center">
                <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mr-4">
                  <Users className="text-primary text-xl" />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-slate-900">Referral Rewards</h3>
                  <p className="text-sm text-slate-600">Earn 30% commission on every referral</p>
                </div>
              </div>
              <div className="flex items-center">
                <div className="bg-green-500/10 w-12 h-12 rounded-full flex items-center justify-center mr-4">
                  <Calendar className="text-green-500 text-xl" />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-slate-900">Daily Login Bonus</h3>
                  <p className="text-sm text-slate-600">Earn points daily for consistent logins</p>
                </div>
              </div>
              <div className="flex items-center">
                <div className="bg-amber-500/10 w-12 h-12 rounded-full flex items-center justify-center mr-4">
                  <Crown className="text-amber-500 text-xl" />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-slate-900">Subscription Benefits</h3>
                  <p className="text-sm text-slate-600">Higher tiers unlock better earning potential</p>
                </div>
              </div>
            </div>

            {/* Pricing Preview */}
            <div className="mt-8 grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white rounded-lg p-3 border">
                <div className="font-semibold text-slate-900">Basic</div>
                <div className="text-primary font-bold">$10/mo</div>
              </div>
              <div className="bg-white rounded-lg p-3 border-2 border-primary">
                <div className="font-semibold text-slate-900">Standard</div>
                <div className="text-primary font-bold">$25/mo</div>
              </div>
              <div className="bg-white rounded-lg p-3 border">
                <div className="font-semibold text-slate-900">Premium</div>
                <div className="text-primary font-bold">$100/mo</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}