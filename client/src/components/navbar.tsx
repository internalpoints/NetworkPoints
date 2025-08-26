import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ChartLine } from "lucide-react";
import { useLocation } from "wouter";

export default function Navbar() {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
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
            {isAuthenticated && user ? (
              <>
                <span className="text-slate-600 text-sm">
                  Welcome, {user.username}
                </span>
                <Button 
                  variant="ghost" 
                  onClick={handleLogout}
                  data-testid="button-logout"
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
