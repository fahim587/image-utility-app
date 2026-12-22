
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import axios from "axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || null
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const requestIdRef = useRef(0);

  const clearAuthStorage = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("plan");
  };

  const fetchProfile = useCallback(async (currentToken, signal) => {
    const requestId = ++requestIdRef.current;

    if (!currentToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || "";

      const res = await axios.get(`${apiUrl}/api/auth/profile`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
        signal,
      });

      // Ignore outdated requests.
      if (
        signal?.aborted ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      const verifiedUser = res.data;

      if (!verifiedUser?._id) {
        throw new Error("Invalid profile response.");
      }

      // Only accept user information verified by the backend.
      setUser(verifiedUser);

      localStorage.setItem("userId", verifiedUser._id);
      localStorage.setItem(
        "plan",
        String(verifiedUser.plan || "free").toLowerCase()
      );
    } catch (error) {
      if (
        axios.isCancel(error) ||
        error.code === "ERR_CANCELED" ||
        signal?.aborted ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      console.error("Auth profile fetch error:", error);

      // Never retain unverified or outdated user data.
      setUser(null);

      // The current profile middleware returns 400 for invalid tokens.
      // Treat 400 and 401 as authentication failures for this endpoint.
      const status = error.response?.status;

      if (status === 400 || status === 401) {
        clearAuthStorage();
        setToken(null);
      }
    } finally {
      if (
        !signal?.aborted &&
        requestId === requestIdRef.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    if (token) {
      fetchProfile(token, controller.signal);
    } else {
      requestIdRef.current += 1;
      setUser(null);
      setLoading(false);
    }

    return () => {
      controller.abort();
    };
  }, [token, fetchProfile]);

  // userData is intentionally not trusted.
  // The backend profile endpoint is the source of truth.
  const login = (newToken) => {
    if (!newToken) {
      console.error("Login failed: missing authentication token.");
      return;
    }

    localStorage.setItem("token", newToken);
    localStorage.removeItem("userId");
    localStorage.removeItem("plan");

    setUser(null);
    setLoading(true);
    setToken(newToken);
  };

  const logout = () => {
    requestIdRef.current += 1;
    clearAuthStorage();
    setToken(null);
    setUser(null);
    setLoading(false);
  };

  const refetchUser = useCallback(() => {
    if (token) {
      return fetchProfile(token);
    } else {
      setUser(null);
      setLoading(false);
    }
  }, [token, fetchProfile]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        logout,
        refetchUser,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
