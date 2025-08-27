import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Sidebar from "@/components/sidebar";
import { ArrowDownCircle, ArrowUpCircle, Gift, Users, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export default function Transactions() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [filterType, setFilterType] = useState<string>('all');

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

  const { data: transactions, isLoading: loadingTransactions } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
    retry: false,
  });

  const getTransactionIcon = (type: string) => {
    switch(type) {
      case 'deposit':
        return <ArrowDownCircle className="text-green-500" />;
      case 'withdrawal':
        return <ArrowUpCircle className="text-red-500" />;
      case 'daily_bonus':
        return <Gift className="text-amber-500" />;
      case 'referral':
        return <Users className="text-blue-500" />;
      default:
        return <AlertCircle className="text-slate-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'completed':
      case 'approved':
        return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-800">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-800">{status}</Badge>;
    }
  };

  const formatAmount = (amount: string, type: string) => {
    const value = parseFloat(amount);
    if (type === 'withdrawal') {
      return `-$${value.toFixed(2)}`;
    }
    return `+$${value.toFixed(2)}`;
  };

  const filteredTransactions = transactions?.filter(t => {
    if (filterType === 'all') return true;
    return t.type === filterType;
  }) || [];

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
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 mt-12 lg:mt-0">Transaction History</h1>
              <p className="text-slate-600">View all your deposits, withdrawals, bonuses, and commissions</p>
            </div>

            {/* Filter Section */}
            <div className="mb-6">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[200px]" data-testid="select-filter-type">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Transactions</SelectItem>
                  <SelectItem value="deposit">Deposits</SelectItem>
                  <SelectItem value="withdrawal">Withdrawals</SelectItem>
                  <SelectItem value="daily_bonus">Daily Bonuses</SelectItem>
                  <SelectItem value="referral">Referral Commissions</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Transactions List */}
            <Card>
              <CardContent className="p-0">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {filterType === 'all' ? 'All Transactions' : `${filterType.replace('_', ' ').charAt(0).toUpperCase() + filterType.replace('_', ' ').slice(1)}`}
                  </h3>
                </div>
                <div className="p-6">
                  {loadingTransactions ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    </div>
                  ) : filteredTransactions.length > 0 ? (
                    <div className="space-y-4">
                      {filteredTransactions.map((transaction: any) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 hover:shadow-md transition-shadow"
                          data-testid={`transaction-item-${transaction.id}`}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="flex-shrink-0">
                              {getTransactionIcon(transaction.type)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {transaction.description || transaction.type.replace('_', ' ').charAt(0).toUpperCase() + transaction.type.replace('_', ' ').slice(1)}
                              </p>
                              <p className="text-sm text-slate-600">
                                {new Date(transaction.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <span 
                              className={`font-bold text-lg ${
                                transaction.type === 'withdrawal' ? 'text-red-500' : 'text-green-500'
                              }`}
                              data-testid={`text-amount-${transaction.id}`}
                            >
                              {formatAmount(transaction.amount, transaction.type)}
                            </span>
                            {getStatusBadge(transaction.status)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-900 mb-2">No Transactions Found</h3>
                      <p className="text-slate-600">
                        {filterType === 'all' 
                          ? "You don't have any transactions yet."
                          : `No ${filterType.replace('_', ' ')} transactions found.`}
                      </p>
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