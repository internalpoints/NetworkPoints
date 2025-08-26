import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type AdminLoginData = {
  username: string;
  password: string;
};

type AdminUser = {
  username: string;
  role: string;
};

export function useAdminAuth() {
  const { toast } = useToast();
  
  const { data: adminUser, isLoading } = useQuery<AdminUser>({
    queryKey: ["/api/admin/user"],
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: AdminLoginData) => {
      const res = await apiRequest("POST", "/api/admin/login", credentials);
      return await res.json();
    },
    onSuccess: (data: { user: AdminUser }) => {
      queryClient.setQueryData(["/api/admin/user"], data.user);
      toast({
        title: "Admin Login Successful",
        description: "Welcome to the admin panel",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Admin Login Failed",
        description: error.message || "Invalid admin credentials",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/admin/user"], null);
      toast({
        title: "Admin Logged Out",
        description: "Admin session ended",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    adminUser,
    isLoading,
    isAdminAuthenticated: !!adminUser,
    loginMutation,
    logoutMutation,
  };
}