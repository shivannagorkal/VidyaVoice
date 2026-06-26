import { createContext, useContext, useState, useEffect } from "react";
import { setAccessToken, registerAuthFailureHandler } from "../services/apiClient";
import {
  loginUser,
  registerUser,
  refreshSession,
  logoutUser,
  forgotPassword as forgotPasswordApi,
  resetPassword as resetPasswordApi,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize Auth Failure Handler to log out on expired refresh tokens
  useEffect(() => {
    registerAuthFailureHandler(() => {
      setUser(null);
      setAccessToken("");
    });
  }, []);

  // Try to refresh token silently on mount to maintain user sessions
  useEffect(() => {
    async function checkSession() {
      try {
        const data = await refreshSession();
        setAccessToken(data.accessToken);
        setUser(data.user);
      } catch (err) {
        console.warn("Silent refresh failed or no active session:", err.message);
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  async function login(email, password) {
    setError(null);
    try {
      const data = await loginUser({ email, password });
      setAccessToken(data.accessToken);
      setUser(data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function register(name, email, password, confirmPassword) {
    setError(null);
    try {
      await registerUser({ name, email, password, confirmPassword });
      // Auto login after successful registration
      return await login(email, password);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function forgotPassword(email) {
    setError(null);
    try {
      const data = await forgotPasswordApi({ email });
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function resetPasswordHandler(email, token, newPassword, confirmPassword) {
    setError(null);
    try {
      const data = await resetPasswordApi({ email, token, newPassword, confirmPassword });
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function logout() {
    try {
      await logoutUser();
    } catch (err) {
      console.warn("Logout request failed:", err);
    } finally {
      setUser(null);
      setAccessToken("");
    }
  }

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    register,
    forgotPassword,
    resetPassword: resetPasswordHandler,
    logout,
    setError
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
