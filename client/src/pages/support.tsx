import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/sidebar";
import { MessageCircle, Phone, Clock, Mail } from "lucide-react";

export default function Support() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  const whatsappNumber = "+92-XXX-XXXXXXX"; // Replace with actual support number
  const whatsappLink = "https://wa.me/92XXXXXXXXXX"; // Replace with actual WhatsApp number (without dashes)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <Sidebar />
        
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Support Center</h1>
              <p className="text-slate-600">Get help and support for your account</p>
            </div>

            {/* WhatsApp Support Card */}
            <Card className="mb-6">
              <CardContent className="p-8">
                <div className="flex items-center justify-center mb-6">
                  <div className="bg-green-100 p-4 rounded-full">
                    <MessageCircle className="w-12 h-12 text-green-600" />
                  </div>
                </div>
                
                <h2 className="text-2xl font-semibold text-center text-slate-900 mb-4">
                  Contact Us on WhatsApp
                </h2>
                
                <p className="text-center text-slate-600 mb-6">
                  For immediate assistance, reach out to our support team on WhatsApp
                </p>
                
                <div className="bg-slate-50 rounded-lg p-6 mb-6">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <Phone className="w-5 h-5 text-green-600" />
                    <span className="text-xl font-semibold text-slate-900" data-testid="text-whatsapp-number">
                      {whatsappNumber}
                    </span>
                  </div>
                  
                  <div className="text-center">
                    <Button
                      asChild
                      className="bg-green-600 hover:bg-green-700"
                      size="lg"
                      data-testid="button-whatsapp-chat"
                    >
                      <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="w-5 h-5 mr-2" />
                        Click to Chat on WhatsApp
                      </a>
                    </Button>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Support Hours</h3>
                  <div className="space-y-2">
                    <div className="flex items-center text-slate-600">
                      <Clock className="w-4 h-4 mr-2 text-slate-400" />
                      <span>Monday - Friday: 9:00 AM - 6:00 PM</span>
                    </div>
                    <div className="flex items-center text-slate-600">
                      <Clock className="w-4 h-4 mr-2 text-slate-400" />
                      <span>Saturday: 10:00 AM - 4:00 PM</span>
                    </div>
                    <div className="flex items-center text-slate-600">
                      <Clock className="w-4 h-4 mr-2 text-slate-400" />
                      <span>Sunday: Closed</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* FAQ Card */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Common Topics</h3>
                <div className="space-y-4">
                  <div className="border-l-4 border-primary pl-4">
                    <h4 className="font-medium text-slate-900 mb-1">Account Issues</h4>
                    <p className="text-sm text-slate-600">
                      Problems with login, password reset, or account access
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h4 className="font-medium text-slate-900 mb-1">Payment & Subscriptions</h4>
                    <p className="text-sm text-slate-600">
                      Questions about deposits, withdrawals, or subscription plans
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h4 className="font-medium text-slate-900 mb-1">Referrals & Bonuses</h4>
                    <p className="text-sm text-slate-600">
                      Help with referral codes, commissions, and daily bonuses
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h4 className="font-medium text-slate-900 mb-1">Technical Support</h4>
                    <p className="text-sm text-slate-600">
                      App not working properly or encountering errors
                    </p>
                  </div>
                </div>
                
                <p className="text-sm text-slate-500 mt-6 text-center">
                  For all inquiries, please contact us on WhatsApp at {whatsappNumber}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}