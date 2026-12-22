
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  User,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";

export default function AuthPage() {
  const navigate = useNavigate();
  const API = import.meta.env.VITE_API_URL || "";

  const {
    token,
    user,
    loading: authLoading,
    login,
  } = useAuth();

  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Redirect only after backend profile verification.
  useEffect(() => {
    if (token && user && !authLoading) {
      navigate("/dashboard", { replace: true });
    }
  }, [token, user, authLoading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || authLoading) return;

    if (
      !email.trim() ||
      !password ||
      (mode === "signup" && !name.trim())
    ) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      const endpoint =
        mode === "login"
          ? "/api/auth/login"
          : "/api/auth/signup";

      const payload =
        mode === "login"
          ? {
              email: email.trim(),
              password,
            }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
            };

      const res = await axios.post(
        `${API}${endpoint}`,
        payload
      );

      const receivedToken = res.data?.token;

      if (
        typeof receivedToken !== "string" ||
        !receivedToken.trim()
      ) {
        throw new Error(
          "Authentication token was not returned."
        );
      }

      // AuthContext stores the token and verifies the profile.
      // Login/signup response user data is not trusted.
      login(receivedToken);

      toast.success(
        mode === "login"
          ? "Login successful. Verifying account..."
          : "Account created. Verifying account..."
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Authentication failed"
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    if (loading || authLoading) return;

    setMode((current) =>
      current === "login" ? "signup" : "login"
    );

    setPassword("");
    setShowPassword(false);
  };

  const isBusy = loading || (token && authLoading);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB]">
      <div className="w-[420px] max-w-[calc(100%-2rem)] bg-white p-10 rounded-3xl shadow-lg">
        <div className="text-center mb-8">
          <Sparkles
            className="mx-auto mb-4 text-blue-500"
            size={32}
          />

          <h2 className="text-3xl font-bold">
            {mode === "login"
              ? "Welcome Back"
              : "Create Account"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence>
            {mode === "signup" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative"
              >
                <User
                  className="absolute left-3 top-3 text-gray-400"
                  size={18}
                />

                <input
                  type="text"
                  placeholder="Full Name"
                  autoComplete="name"
                  required
                  disabled={isBusy}
                  className="w-full border p-3 pl-10 rounded-xl disabled:opacity-60"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <Mail
              className="absolute left-3 top-3 text-gray-400"
              size={18}
            />

            <input
              type="email"
              placeholder="Email"
              autoComplete="email"
              required
              disabled={isBusy}
              className="w-full border p-3 pl-10 rounded-xl disabled:opacity-60"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="relative">
            <Lock
              className="absolute left-3 top-3 text-gray-400"
              size={18}
            />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              autoComplete={
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
              required
              disabled={isBusy}
              className="w-full border p-3 pl-10 pr-10 rounded-xl disabled:opacity-60"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              type="button"
              className="absolute right-3 top-3"
              onClick={() =>
                setShowPassword((value) => !value)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              disabled={isBusy}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {mode === "login" && (
            <div className="text-right text-sm">
              <button
                type="button"
                className="text-blue-500"
                onClick={() =>
                  navigate("/forgot-password")
                }
                disabled={isBusy}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {token && authLoading && (
            <p className="text-sm text-blue-600 text-center">
              Verifying your account...
            </p>
          )}

          <motion.button
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={!!isBusy}
            className="w-full bg-blue-500 text-white py-3 rounded-xl disabled:opacity-60"
          >
            {isBusy
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </motion.button>
        </form>

        <div className="text-center mt-6 text-sm">
          {mode === "login"
            ? "New here?"
            : "Already have account?"}

          <button
            type="button"
            onClick={toggleMode}
            disabled={isBusy}
            className="text-blue-500 ml-2 disabled:opacity-60"
          >
            {mode === "login"
              ? "Create account"
              : "Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}