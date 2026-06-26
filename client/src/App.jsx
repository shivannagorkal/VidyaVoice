import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import LoginForm from "./screens/auth/LoginForm";
import RegisterForm from "./screens/auth/RegisterForm";
import ForgotPasswordForm from "./screens/auth/ForgotPasswordForm";
import ResetPasswordForm from "./screens/auth/ResetPasswordForm";
import MainApp from "./screens/MainApp";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import "./App.css";

export default function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="app app-wide" style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <div className="bg-orb orb1" />
        <div className="bg-orb orb2" />
        <div className="bg-orb orb3" />
        <div style={{ textAlign: "center" }}>
          <div className="logo" style={{ fontSize: "3rem", marginBottom: "20px" }}>
            <span className="logo-v">V</span><span className="logo-text">idyaVoice</span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>Initializing your AI learning environment...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Protected Routes: Authenticated users only */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainApp />
          </ProtectedRoute>
        }
      />

      {/* Public Routes: Unauthenticated/guest users only */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginForm />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterForm />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPasswordForm />
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <ResetPasswordForm />
          </PublicRoute>
        }
      />

      {/* Catch-all Route: Redirect to / (will be handled by ProtectedRoute/PublicRoute) */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}