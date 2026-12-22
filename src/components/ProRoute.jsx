import { Navigate } from "react-router-dom";
import { useAuth } from "../pages/AuthContext";

export default function ProRoute({ children }) {
  const { token, user, loading } = useAuth();

  if (!token) return <Navigate to="/login" replace />;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const plan = String(user.plan || "free").trim().toLowerCase();
  const hasPaidAccess =
    user.isPro === true || plan === "pro" || plan === "studio";

  if (!hasPaidAccess) return <Navigate to="/pricing" replace />;

  return children;
}
