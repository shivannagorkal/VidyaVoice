import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const { login, register, error: authError, setError } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  const toggleMode = (signUpMode) => {
    if (signUpMode === isSignUp) return;
    setIsSignUp(signUpMode);
    setEmail("");
    setPassword("");
    setName("");
    setLocalError("");
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setError(null);

    if (!email.trim() || !password.trim() || (isSignUp && !name.trim())) {
      setLocalError("Please fill in all fields.");
      return;
    }

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      console.error("Auth process error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const displayedError = localError || authError;

  return (
    <div className="app auth-page" style={{ padding: "16px", minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div className="bg-orb orb1" />
      <div className="bg-orb orb2" />
      <div className="bg-orb orb3" />
      
      <div className="auth-box" style={{ maxWidth: "400px", width: "100%", padding: "40px 32px", borderRadius: "24px", background: "rgba(16, 15, 20, 0.7)", border: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(20px)" }}>
        
        {/* ── Logo SVG (Hexagon with Dot) ─────────────────────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "28px" }}>
          <svg viewBox="0 0 100 100" width="56" height="56" style={{ marginBottom: "16px" }}>
            <polygon points="50,5 90,25 90,75 50,95 10,75 10,25" fill="none" stroke="#6366f1" strokeWidth="4" />
            <polygon points="50,15 80,30 80,70 50,85 20,70 20,30" fill="rgba(99, 102, 241, 0.15)" stroke="#6366f1" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="7" fill="white" />
          </svg>
          
          <h1 style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--cream)", marginBottom: "4px", letterSpacing: "-0.5px" }}>
            {isSignUp ? "Create Account" : "Welcome Back"}
          </h1>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", letterSpacing: "0.05em" }}>
            Intelligence Refined
          </p>
        </div>

        {/* ── Tab Switcher Capsule ────────────────────────────────────────── */}
        <div style={{ display: "flex", background: "rgba(255, 255, 255, 0.04)", borderRadius: "99px", padding: "4px", marginBottom: "24px", border: "1px solid rgba(255, 255, 255, 0.04)" }}>
          <button
            type="button"
            onClick={() => toggleMode(false)}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "99px",
              border: "none",
              background: !isSignUp ? "#6366f1" : "transparent",
              color: !isSignUp ? "white" : "rgba(255,255,255,0.45)",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 600,
              transition: "all 0.2s ease"
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => toggleMode(true)}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "99px",
              border: "none",
              background: isSignUp ? "#6366f1" : "transparent",
              color: isSignUp ? "white" : "rgba(255,255,255,0.45)",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 600,
              transition: "all 0.2s ease"
            }}
          >
            Sign Up
          </button>
        </div>

        {displayedError && (
          <div style={{
            background: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.25)",
            color: "#f87171",
            padding: "10px 14px",
            borderRadius: "10px",
            fontSize: "0.78rem",
            marginBottom: "16px",
            textAlign: "center",
            lineHeight: "1.4"
          }}>
            {displayedError}
          </div>
        )}

        {/* ── Form Enclosures ────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          
          {isSignUp && (
            <div style={{ background: "#ffffff", borderRadius: "99px", display: "flex", alignItems: "center", padding: "2px 18px", border: "1px solid rgba(0,0,0,0.05)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  flex: 1,
                  padding: "12px 0",
                  fontSize: "0.88rem",
                  color: "#1f2937",
                  marginLeft: "10px",
                  fontFamily: '"Sora", sans-serif'
                }}
              />
            </div>
          )}

          <div style={{ background: "#ffffff", borderRadius: "99px", display: "flex", alignItems: "center", padding: "2px 18px", border: "1px solid rgba(0,0,0,0.05)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                flex: 1,
                padding: "12px 0",
                fontSize: "0.88rem",
                color: "#1f2937",
                marginLeft: "10px",
                fontFamily: '"Sora", sans-serif'
              }}
            />
          </div>

          <div style={{ background: "#ffffff", borderRadius: "99px", display: "flex", alignItems: "center", padding: "2px 18px", border: "1px solid rgba(0,0,0,0.05)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                flex: 1,
                padding: "12px 0",
                fontSize: "0.88rem",
                color: "#1f2937",
                marginLeft: "10px",
                fontFamily: '"Sora", sans-serif'
              }}
            />
          </div>

          {/* ── Checkbox / Forgot Link Row ───────────────────────────────── */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "4px", marginBottom: "8px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
              <input 
                type="checkbox" 
                style={{ 
                  accentColor: "#6366f1",
                  width: "14px",
                  height: "14px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "4px"
                }} 
              />
              Remember me
            </label>
            <a href="#forgot" onClick={(e) => { e.preventDefault(); alert("Forgot password functionality mocked."); }} style={{ color: "var(--text-muted)", textDecoration: "none", transition: "color 0.2s" }} onMouseOver={(e) => e.target.style.color = "white"} onMouseOut={(e) => e.target.style.color = "var(--text-muted)"}>
              Forgot Password?
            </a>
          </div>

          {/* ── Submit Action Button ─────────────────────────────────────── */}
          <button
            type="submit"
            disabled={loading}
            style={{
              background: "linear-gradient(135deg, #4f46e5, #6366f1)",
              color: "white",
              borderRadius: "99px",
              padding: "14px",
              fontSize: "0.88rem",
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              border: "none",
              transition: "transform 0.1s, filter 0.2s",
              opacity: loading ? 0.8 : 1,
              marginTop: "8px",
              boxShadow: "0 4px 12px rgba(79, 70, 229, 0.3)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center"
            }}
            onMouseOver={(e) => { if (!loading) e.target.style.filter = "brightness(1.1)"; }}
            onMouseOut={(e) => { if (!loading) e.target.style.filter = "none"; }}
            onMouseDown={(e) => { if (!loading) e.target.style.transform = "scale(0.98)"; }}
            onMouseUp={(e) => { if (!loading) e.target.style.transform = "scale(1)"; }}
          >
            {loading ? "Accessing..." : isSignUp ? "Create Account" : "Access Workspace"}
          </button>
        </form>

        <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "28px", textAlign: "center", lineHeight: 1.6 }}>
          By accessing the workspace, you agree to our Terms of Service.<br />
          Your learning data is private and secure.
        </p>
      </div>
    </div>
  );
}
