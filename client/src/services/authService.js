/**
 * Auth Service — mirrors backend auth routes at /api/v2/auth/*
 *
 * POST /api/v2/auth/register       → register
 * POST /api/v2/auth/login          → login
 * POST /api/v2/auth/forgot-password → forgotPassword
 * POST /api/v2/auth/reset-password  → resetPassword
 * POST /api/v2/auth/refresh        → refreshSession
 * POST /api/v2/auth/logout         → logout
 */

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

/**
 * Register a new user.
 * @param {{ name: string, email: string, password: string, confirmPassword: string }} data
 * @returns {Promise<{ message: string, user: object }>}
 */
export async function registerUser({ name, email, password, confirmPassword }) {
  const res = await fetch(`${API_BASE}/api/v2/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ name, email, password, confirmPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Registration failed");
  return data;
}

/**
 * Login with email and password.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ accessToken: string, user: object }>}
 */
export async function loginUser({ email, password }) {
  const res = await fetch(`${API_BASE}/api/v2/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  return data;
}

/**
 * Request a password reset token for the given email.
 * @param {{ email: string }} data
 * @returns {Promise<{ message: string, devToken?: string }>}
 */
export async function forgotPassword({ email }) {
  const res = await fetch(`${API_BASE}/api/v2/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Forgot password request failed");
  return data;
}

/**
 * Reset password using the token received from forgot-password.
 * @param {{ email: string, token: string, newPassword: string, confirmPassword: string }} data
 * @returns {Promise<{ message: string }>}
 */
export async function resetPassword({ email, token, newPassword, confirmPassword }) {
  const res = await fetch(`${API_BASE}/api/v2/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, token, newPassword, confirmPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Password reset failed");
  return data;
}

/**
 * Silently refresh the access token using the HTTP-only refresh cookie.
 * @returns {Promise<{ accessToken: string, user: object }>}
 */
export async function refreshSession() {
  const res = await fetch(`${API_BASE}/api/v2/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Session refresh failed");
  return data;
}

/**
 * Logout and clear the refresh token cookie.
 * @returns {Promise<{ message: string }>}
 */
export async function logoutUser() {
  const res = await fetch(`${API_BASE}/api/v2/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Logout failed");
  return data;
}
