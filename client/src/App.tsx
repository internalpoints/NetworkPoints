import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import AdminButton from "@/components/AdminButton";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Subscriptions from "@/pages/subscriptions";
import Deposit from "@/pages/deposit";
import Withdraw from "@/pages/withdraw";
import Referrals from "@/pages/referrals";
import Transactions from "@/pages/transactions";
import Support from "@/pages/support";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminSubscriptions from "@/pages/admin/subscriptions";
import AdminDeposits from "@/pages/admin/deposits";
import AdminWithdrawals from "@/pages/admin/withdrawals";
import AdminPaymentSettings from "@/pages/admin/payment-settings";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { isAdminAuthenticated } = useAdminAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <Switch>
        {!isAuthenticated ? (
          <>
            <Route path="/" component={Landing} />
            <Route path="/admin" component={Landing} />
            <Route path="/admin/:rest*" component={Landing} />
          </>
        ) : isAdminAuthenticated ? (
          <>
            <Route path="/admin/dashboard" component={AdminDashboard} />
            <Route path="/admin/users" component={AdminUsers} />
            <Route path="/admin/subscriptions" component={AdminSubscriptions} />
            <Route path="/admin/deposits" component={AdminDeposits} />
            <Route path="/admin/withdrawals" component={AdminWithdrawals} />
            <Route path="/admin/payment-settings" component={AdminPaymentSettings} />
            <Route path="/" component={AdminDashboard} />
          </>
        ) : (
          <>
            <Route path="/" component={Dashboard} />
            <Route path="/subscriptions" component={Subscriptions} />
            <Route path="/deposit" component={Deposit} />
            <Route path="/withdraw" component={Withdraw} />
            <Route path="/referrals" component={Referrals} />
            <Route path="/transactions" component={Transactions} />
            <Route path="/support" component={Support} />
          </>
        )}
      </Switch>
      
      {/* Admin button appears on all pages */}
      <AdminButton />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
