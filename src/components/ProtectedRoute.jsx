import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({ children, user, requirePro = false }) {
  const location = useLocation();
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600" />
      </div>
    );
  }

  const plan = String(user.plan || "free").trim().toLowerCase();
  const hasPaidAccess =
    user.isPro === true || plan === "pro" || plan === "studio";

  if (requirePro && !hasPaidAccess) {
    return <Navigate to="/pricing" replace />;
  }

  return children;
}
