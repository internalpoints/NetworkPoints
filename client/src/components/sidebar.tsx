import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ChartLine, Home, Crown, Plus, Minus, Users, LogOut } from "lucide-react";

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Subscriptions', href: '/subscriptions', icon: Crown },
  { name: 'Deposit', href: '/deposit', icon: Plus },
  { name: 'Withdraw', href: '/withdraw', icon: Minus },
  { name: 'Referrals', href: '/referrals', icon: Users },
];

export default function Sidebar() {
  const [location] = useLocation();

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
    <div className="w-64 bg-white shadow-sm border-r border-slate-200 min-h-screen">
      <div className="p-6">
        <div className="flex items-center mb-8">
          <ChartLine className="text-primary text-2xl mr-2" />
          <span className="font-bold text-xl text-slate-900">EarnFlow</span>
        </div>
        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={cn(
                  "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                  isActive
                    ? "text-primary bg-primary/10"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                )} 
                data-testid={`nav-link-${item.name.toLowerCase()}`}
              >
                <Icon className="mr-3 h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="absolute bottom-0 w-64 p-6 border-t border-slate-200">
        <button 
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          data-testid="button-logout"
        >
          <LogOut className="mr-3 h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
