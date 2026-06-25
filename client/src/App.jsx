import { useAuth } from "./context/AuthContext";
import LoginScreen from "./components/LoginScreen";
import MainApp from "./components/MainApp";
import "./App.css";

export default function App() {
  const { isAuthenticated, loading } = useAuth();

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
    <>
      {!isAuthenticated ? <LoginScreen /> : <MainApp />}
    </>
  );
}