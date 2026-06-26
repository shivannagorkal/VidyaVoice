import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || "access_secret_123";
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || "refresh_secret_123";

// Helper: Password complexity check
function isStrongPassword(password) {
  // Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number, 1 special char
  const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return strongPasswordRegex.test(password);
}

/**
 * Register a new user
 * Expects: name, email, password, confirmPassword
 */
export async function register(req, res) {
  const { name, email, password, confirmPassword } = req.body;

  // 1. Basic validation
  if (!name || !email || !password || !confirmPassword) {
    return res.status(400).json({ error: "All fields are required (name, email, password, confirmPassword)" });
  }

  // 2. Validate password match
  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  // 3. Password strength check
  if (!isStrongPassword(password)) {
    return res.status(400).json({
      error: "Password must be at least 8 characters long, and contain at least one uppercase letter, one lowercase letter, one number, and one special character."
    });
  }

  try {
    const sanitizedEmail = email.toLowerCase().trim();

    // 4. Check if user already exists
    const existingUser = await User.findOne({ email: sanitizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "A user with this email already exists" });
    }

    // 5. Hash password with 12 salt rounds (stronger hashing security)
    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = new User({
      name: name.trim(),
      email: sanitizedEmail,
      password: hashedPassword
    });

    await newUser.save();

    res.status(201).json({
      message: "Registration successful",
      user: { id: newUser._id.toString(), name: newUser.name, email: newUser.email }
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "Internal server error during registration" });
  }
}

/**
 * Login user
 * Expects: email, password
 */
export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const sanitizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: sanitizedEmail });

    // Generic error message for both non-existent users and wrong passwords to prevent user enumeration
    const invalidCredentialsMsg = "Invalid email or password";

    if (!user) {
      return res.status(401).json({ error: invalidCredentialsMsg });
    }

    // 1. Brute-force protection check: Is the account locked?
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(403).json({
        error: `Account is temporarily locked due to too many failed login attempts. Please try again in ${minutesLeft} minutes.`
      });
    }

    // 2. Validate Password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      // Mismatch: increment login attempts
      user.loginAttempts += 1;

      // If failed attempts reach 5, lock account for 1 hour
      if (user.loginAttempts >= 5) {
        user.lockUntil = Date.now() + 1 * 60 * 60 * 1000; // 1 hour lockout
        console.warn(`Account locked: ${sanitizedEmail} locked out due to 5 consecutive failures.`);
      }

      await user.save();

      if (user.loginAttempts >= 5) {
        return res.status(403).json({
          error: "Account has been locked due to too many failed login attempts. Please try again in 60 minutes."
        });
      }

      return res.status(401).json({ error: invalidCredentialsMsg });
    }

    // 3. Login success: Reset failed attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    const payload = { id: user._id.toString(), email: user.email, name: user.name };
    const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: "15m" });
    const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: "7d" });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      accessToken,
      user: { id: user._id.toString(), name: user.name, email: user.email }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error during login" });
  }
}

/**
 * Forget password
 * Expects: email
 */
export async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  try {
    const sanitizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: sanitizedEmail });

    // Standard response to avoid email enumeration
    const successMsg = "If the email is registered, a password reset token has been generated and logged.";

    if (!user) {
      // Silent success for non-existent users
      return res.json({ message: successMsg });
    }

    // 1. Generate secure random reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // 2. Hash and store it with a 15-minute expiry
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

    await user.save();

    // 3. Since there's no SMTP server, print details to server logs for developer testing
    console.log("==========================================");
    console.log(`PASSWORD RESET REQUESTED FOR: ${sanitizedEmail}`);
    console.log(`RESET TOKEN: ${resetToken}`);
    console.log(`RESET LINK MOCK: http://localhost:5173/reset-password?token=${resetToken}&email=${encodeURIComponent(sanitizedEmail)}`);
    console.log("==========================================");

    res.json({
      message: successMsg,
      // Provide token in response for easier local testing/frontend support
      devToken: resetToken
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Internal server error during forgot password request" });
  }
}

/**
 * Reset password
 * Expects: email, token, newPassword, confirmPassword
 */
export async function resetPassword(req, res) {
  const { email, token, newPassword, confirmPassword } = req.body;

  if (!email || !token || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: "All fields are required (email, token, newPassword, confirmPassword)" });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: "New password must be at least 8 characters long, and contain at least one uppercase letter, one lowercase letter, one number, and one special character."
    });
  }

  try {
    const sanitizedEmail = email.toLowerCase().trim();

    // Hash incoming token to match db record
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find valid token matching email
    const user = await User.findOne({
      email: sanitizedEmail,
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ error: "Invalid or expired password reset token" });
    }

    // Update password
    user.password = await bcrypt.hash(newPassword, 12);

    // Clear reset tokens and reset lockout attempts
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.loginAttempts = 0;
    user.lockUntil = undefined;

    await user.save();

    res.json({ message: "Password reset successful. You can now login with your new password." });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Internal server error during password reset" });
  }
}

/**
 * Refresh Token
 */
export function refreshToken(req, res) {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ error: "Refresh token required" });
  }

  jwt.verify(refreshToken, REFRESH_TOKEN_SECRET, async (err, payload) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired refresh token" });
    }

    try {
      const user = await User.findById(payload.id);
      if (!user) {
        return res.status(403).json({ error: "User not found" });
      }

      const newPayload = { id: user._id.toString(), email: user.email, name: user.name };
      const accessToken = jwt.sign(newPayload, ACCESS_TOKEN_SECRET, { expiresIn: "15m" });
      res.json({
        accessToken,
        user: { id: user._id.toString(), name: user.name, email: user.email }
      });
    } catch (dbErr) {
      console.error("Token refresh db error:", dbErr);
      return res.status(500).json({ error: "Internal server error during token refresh" });
    }
  });
}

/**
 * Logout
 */
export function logout(req, res) {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.json({ message: "Successfully logged out" });
}
