import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import AdminLoginModal from "./AdminLoginModal";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

export default function AdminButton() {
  const [showModal, setShowModal] = useState(false);
  const { isAdminAuthenticated } = useAdminAuth();
  const { logoutMutation } = useAuth();
  const [, setLocation] = useLocation();

  const handleAdminSuccess = () => {
    setLocation("/admin/dashboard");
  };

  const handleAdminLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40">
        {isAdminAuthenticated ? (
          <Button
            onClick={handleAdminLogout}
            variant="outline"
            size="sm"
            className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
            data-testid="button-admin-logout"
          >
            <Shield className="h-4 w-4 mr-2" />
            Admin Logout
          </Button>
        ) : (
          <Button
            onClick={() => setShowModal(true)}
            variant="outline"
            size="sm"
            className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
            data-testid="button-only-for-admins"
          >
            <Shield className="h-4 w-4 mr-2" />
            Only for Admins
          </Button>
        )}
      </div>

      <AdminLoginModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={handleAdminSuccess}
      />
    </>
  );
}