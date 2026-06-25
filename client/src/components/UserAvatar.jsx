import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function UserAvatar() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const name = user?.name || "Student";
  const email = user?.email || "";
  const initial = name[0]?.toUpperCase() || email[0]?.toUpperCase() || "S";

  return (
    <div className="user-avatar-wrap" onClick={() => setIsOpen(!isOpen)}>
      <div className="user-avatar-fallback">
        {initial}
      </div>
      {isOpen && (
        <div className="user-dropdown" style={{ cursor: "default" }} onClick={(e) => e.stopPropagation()}>
          <div className="user-name">{name}</div>
          <div className="user-email" style={{ marginBottom: "10px" }}>{email}</div>
          <button className="signout-btn" onClick={logout}>Sign Out</button>
        </div>
      )}
    </div>
  );
}
