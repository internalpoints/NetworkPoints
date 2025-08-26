import { useAuth } from "./useAuth";

export function useAdminAuth() {
  const { user, isLoading } = useAuth();
  
  const isAdminAuthenticated = user?.role === 'admin';
  
  return {
    isAdminAuthenticated,
    isLoading,
  };
}