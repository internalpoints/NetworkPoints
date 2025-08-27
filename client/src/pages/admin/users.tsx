import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import AdminSidebar from "@/components/admin-sidebar";
import { Users, Search, Plus, Minus, Edit, MonitorPause, DollarSign, User as UserIcon } from "lucide-react";

export default function AdminUsers() {
  const { toast } = useToast();
  const { isAdminAuthenticated, isLoading } = useAdminAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [pointsAmount, setPointsAmount] = useState('');
  const [pointsDescription, setPointsDescription] = useState('');
  const [showAddPointsDialog, setShowAddPointsDialog] = useState(false);
  const [showSubtractPointsDialog, setShowSubtractPointsDialog] = useState(false);
  const [editPauseUserId, setEditPauseUserId] = useState<string | null>(null);
  const [showEditUserDialog, setShowEditUserDialog] = useState(false);
  const [editUserData, setEditUserData] = useState({
    username: '',
    email: '',
    password: ''
  });

  // Redirect to home if not authenticated as admin
  useEffect(() => {
    if (!isLoading && !isAdminAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Admin access required",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [isAdminAuthenticated, isLoading, toast]);

  const { data: users, isLoading: loadingUsers } = useQuery<User[]>({
    queryKey: searchQuery ? ["/api/admin/users", { search: searchQuery }] : ["/api/admin/users"],
    retry: false,
  });

  const subtractPointsMutation = useMutation({
    mutationFn: async ({ userId, amount, description }: { 
      userId: string; 
      amount: string; 
      description: string;
    }) => {
      await apiRequest("POST", "/api/admin/subtract-points", { userId, amount, description });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Points removed successfully!",
      });
      setShowSubtractPointsDialog(false);
      setSelectedUser(null);
      setPointsAmount('');
      setPointsDescription('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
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
        description: error.message || "Failed to subtract points",
        variant: "destructive",
      });
    },
  });

  const toggleUserStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      await apiRequest("POST", "/api/admin/toggle-user-status", { userId, isActive });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User status updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user status",
        variant: "destructive",
      });
    },
  });

  const editUserMutation = useMutation({
    mutationFn: async ({ userId, username, email, password }: { 
      userId: string;
      username: string;
      email: string;
      password?: string;
    }) => {
      await apiRequest("POST", `/api/admin/update-user/${userId}`, { username, email, password });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User updated successfully!",
      });
      setShowEditUserDialog(false);
      setSelectedUser(null);
      setEditUserData({ username: '', email: '', password: '' });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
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
        description: error.message || "Failed to update user",
        variant: "destructive",
      });
    },
  });

  const addPointsMutation = useMutation({
    mutationFn: async ({ userId, amount, description }: { 
      userId: string; 
      amount: string; 
      description: string;
    }) => {
      await apiRequest("POST", "/api/admin/add-points", { userId, amount, description });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Points added successfully!",
      });
      setShowAddPointsDialog(false);
      setSelectedUser(null);
      setPointsAmount('');
      setPointsDescription('');
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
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
        description: error.message || "Failed to add points",
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
  };

  const openEditUserDialog = (user: any) => {
    setSelectedUser(user);
    setEditUserData({
      username: user.username,
      email: user.email,
      password: ''
    });
    setShowEditUserDialog(true);
  };

  const handleEditUser = () => {
    if (!selectedUser || !editUserData.username || !editUserData.email) {
      toast({
        title: "Error",
        description: "Username and email are required",
        variant: "destructive",
      });
      return;
    }

    editUserMutation.mutate({
      userId: selectedUser.id,
      username: editUserData.username,
      email: editUserData.email,
      password: editUserData.password || undefined
    });
  };

  const openAddPointsDialog = (user: any) => {
    setSelectedUser(user);
    setPointsAmount('');
    setPointsDescription('');
    setShowAddPointsDialog(true);
  };

  const openSubtractPointsDialog = (user: any) => {
    setSelectedUser(user);
    setPointsAmount('');
    setPointsDescription('');
    setShowSubtractPointsDialog(true);
  };

  const handleAddPoints = () => {
    if (!selectedUser || !pointsAmount || parseFloat(pointsAmount) <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    addPointsMutation.mutate({
      userId: selectedUser.id,
      amount: pointsAmount,
      description: pointsDescription || `Manual points addition by admin`
    });
  };

  const handleSubtractPoints = () => {
    if (!selectedUser || !pointsAmount || parseFloat(pointsAmount) <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    subtractPointsMutation.mutate({
      userId: selectedUser.id,
      amount: pointsAmount,
      description: pointsDescription || `Manual points removal by admin`
    });
  };

  const handleToggleUserStatus = (user: any) => {
    toggleUserStatusMutation.mutate({
      userId: user.id,
      isActive: !user.isActive
    });
  };

  const getSubscriptionBadgeColor = (plan: string | null) => {
    switch (plan) {
      case 'basic': return 'bg-slate-100 text-slate-700';
      case 'standard': return 'bg-primary/10 text-primary';
      case 'premium': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (isLoading || !isAdminAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <AdminSidebar />
        
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">User Management</h1>
                <p className="text-slate-600 mt-1">Manage users and point allocations</p>
              </div>
              <Dialog open={showAddPointsDialog} onOpenChange={setShowAddPointsDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary text-white"
                    data-testid="button-add-points-manual"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Points Manually
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Points to User</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    {selectedUser && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="font-medium text-slate-900">{selectedUser.username}</p>
                        <p className="text-sm text-slate-600">Current Balance: ${parseFloat(selectedUser.balance || '0').toFixed(2)}</p>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="points-amount">Amount ($)</Label>
                      <Input
                        id="points-amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={pointsAmount}
                        onChange={(e) => setPointsAmount(e.target.value)}
                        placeholder="0.00"
                        data-testid="input-points-amount"
                      />
                    </div>
                    <div>
                      <Label htmlFor="points-description">Description</Label>
                      <Input
                        id="points-description"
                        value={pointsDescription}
                        onChange={(e) => setPointsDescription(e.target.value)}
                        placeholder="Reason for adding points"
                        data-testid="input-points-description"
                      />
                    </div>
                    <div className="flex space-x-2 pt-4">
                      <Button 
                        onClick={handleAddPoints}
                        disabled={addPointsMutation.isPending}
                        className="flex-1"
                        data-testid="button-confirm-add-points"
                      >
                        {addPointsMutation.isPending ? "Adding..." : "Add Points"}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowAddPointsDialog(false)}
                        className="flex-1"
                        data-testid="button-cancel-add-points"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Subtract Points Dialog */}
              <Dialog open={showSubtractPointsDialog} onOpenChange={setShowSubtractPointsDialog}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Remove Points from User</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    {selectedUser && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="font-medium text-slate-900">{selectedUser.username}</p>
                        <p className="text-sm text-slate-600">Current Balance: ${parseFloat(selectedUser.balance || '0').toFixed(2)}</p>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="subtract-points-amount">Amount to Remove ($)</Label>
                      <Input
                        id="subtract-points-amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={pointsAmount}
                        onChange={(e) => setPointsAmount(e.target.value)}
                        placeholder="0.00"
                        data-testid="input-subtract-points-amount"
                      />
                    </div>
                    <div>
                      <Label htmlFor="subtract-points-description">Description</Label>
                      <Input
                        id="subtract-points-description"
                        value={pointsDescription}
                        onChange={(e) => setPointsDescription(e.target.value)}
                        placeholder="Reason for removing points"
                        data-testid="input-subtract-points-description"
                      />
                    </div>
                    <div className="flex space-x-2 pt-4">
                      <Button 
                        onClick={handleSubtractPoints}
                        disabled={subtractPointsMutation.isPending}
                        variant="destructive"
                        className="flex-1"
                        data-testid="button-confirm-subtract-points"
                      >
                        {subtractPointsMutation.isPending ? "Removing..." : "Remove Points"}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowSubtractPointsDialog(false)}
                        className="flex-1"
                        data-testid="button-cancel-subtract-points"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Edit User Dialog */}
              <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit User Profile</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    {selectedUser && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="font-medium text-slate-900">Editing: {selectedUser.username}</p>
                        <p className="text-sm text-slate-600">User ID: {selectedUser.id}</p>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="edit-username">Username</Label>
                      <Input
                        id="edit-username"
                        value={editUserData.username}
                        onChange={(e) => setEditUserData(prev => ({ ...prev, username: e.target.value }))}
                        placeholder="Enter username"
                        data-testid="input-edit-username"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-email">Email</Label>
                      <Input
                        id="edit-email"
                        type="email"
                        value={editUserData.email}
                        onChange={(e) => setEditUserData(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="Enter email"
                        data-testid="input-edit-email"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-password">New Password (optional)</Label>
                      <Input
                        id="edit-password"
                        type="password"
                        value={editUserData.password}
                        onChange={(e) => setEditUserData(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="Leave blank to keep current password"
                        data-testid="input-edit-password"
                      />
                    </div>
                    <div className="flex space-x-2 pt-4">
                      <Button
                        onClick={handleEditUser}
                        disabled={editUserMutation.isPending}
                        className="flex-1"
                        data-testid="button-save-edit-user"
                      >
                        {editUserMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowEditUserDialog(false)}
                        className="flex-1"
                        data-testid="button-cancel-edit-user"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Search */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <form onSubmit={handleSearch} className="flex space-x-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <Input
                      type="text"
                      placeholder="Search users by username or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="input-user-search"
                    />
                  </div>
                </div>
                <Button type="submit" data-testid="button-search-users">
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card>
            <CardContent className="p-0">
              <div className="p-6 border-b border-slate-200">
                <h3 className="text-lg font-semibold text-slate-900">All Users</h3>
              </div>
              <div className="overflow-x-auto">
                {loadingUsers ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">User</th>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">Balance</th>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">Subscription</th>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">Referrals</th>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">Status</th>
                        <th className="text-left py-4 px-6 font-semibold text-slate-900">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {users && users.length > 0 ? (
                        users.map((user: any) => (
                          <tr key={user.id} className="hover:bg-slate-50" data-testid={`row-user-${user.id}`}>
                            <td className="py-4 px-6">
                              <div className="flex items-center">
                                <div className="bg-primary/10 w-8 h-8 rounded-full flex items-center justify-center mr-3">
                                  <UserIcon className="text-primary text-sm" />
                                </div>
                                <div>
                                  <span className="font-medium text-slate-900" data-testid={`text-username-${user.id}`}>
                                    {user.username}
                                  </span>
                                  {user.email && (
                                    <p className="text-sm text-slate-600">{user.email}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 text-slate-900 font-medium" data-testid={`text-balance-${user.id}`}>
                              ${parseFloat(user.balance || '0').toFixed(2)}
                            </td>
                            <td className="py-4 px-6">
                              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionBadgeColor(user.subscriptionPlan)}`}>
                                {user.subscriptionPlan ? user.subscriptionPlan.charAt(0).toUpperCase() + user.subscriptionPlan.slice(1) : 'None'}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-slate-900">
                              0 {/* TODO: Add referral count from relations */}
                            </td>
                            <td className="py-4 px-6">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                user.isActive 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {user.isActive ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditUserDialog(user)}
                                  className="text-blue-600 hover:text-blue-700"
                                  data-testid={`button-edit-user-${user.id}`}
                                >
                                  <Edit className="w-4 h-4 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openAddPointsDialog(user)}
                                  className="text-green-600 hover:text-green-700"
                                  data-testid={`button-add-points-${user.id}`}
                                >
                                  <Plus className="w-4 h-4 mr-1" />
                                  Add
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openSubtractPointsDialog(user)}
                                  className="text-orange-600 hover:text-orange-700"
                                  data-testid={`button-subtract-points-${user.id}`}
                                >
                                  <Minus className="w-4 h-4 mr-1" />
                                  Remove
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleToggleUserStatus(user)}
                                  disabled={toggleUserStatusMutation.isPending && editPauseUserId === user.id}
                                  className={user.isActive ? "text-red-600 hover:text-red-700" : "text-green-600 hover:text-green-700"}
                                  data-testid={`button-suspend-${user.id}`}
                                >
                                  <MonitorPause className="w-4 h-4 mr-1" />
                                  {user.isActive ? 'Suspend' : 'Activate'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-600">
                            {searchQuery ? 'No users found matching your search' : 'No users found'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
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
