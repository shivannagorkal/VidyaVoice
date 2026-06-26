import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import mongoSanitize from "express-mongo-sanitize";
import rateLimit from "express-rate-limit";

// Database import
import { connectDB } from "./config/db.js";

// Route imports
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";
import speakRoutes from "./routes/speak.js";

// Middleware imports
import { authenticateToken } from "./middleware/auth.js";

// Connect to MongoDB
connectDB();

const app = express();

// ── Keep Render awake — ping self every 14 minutes ───────────────────────────
const RENDER_URL = process.env.RENDER_URL;
if (RENDER_URL) {
  setInterval(async () => {
    try {
      await fetch(`${RENDER_URL}/health`);
      console.log("Self-ping OK");
    } catch (e) {
      console.warn("Self-ping failed:", e.message);
    }
  }, 14 * 60 * 1000);
  console.log(`Keep-alive enabled → ${RENDER_URL}/health`);
}

// ── Security Middlewares ─────────────────────────────────────────────────────
app.use(helmet()); // Secure HTTP headers
app.use(mongoSanitize()); // Prevent NoSQL Injection

// Rate Limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per window
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable legacy headers
  message: { error: "Too many requests, please try again after 15 minutes" }
});
app.use(globalLimiter);

// Strict rate limiting for authentication (brute-force prevention)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many auth attempts from this IP, please try again after 15 minutes" }
});
app.use("/api/auth", authLimiter);

// CORS options configured with credentials sharing (cookies) with frontend
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Mount routers
app.use("/api/v2/auth", authRoutes);
app.use("/api/v2/chat", authenticateToken, chatRoutes);
app.use("/api/v2/speak", authenticateToken, speakRoutes);

// Health check endpoint
app.get("/health", (_, res) => res.json({ status: "ok", service: "VidyaVoice" }));

// Test voices endpoint (remains unprotected for dev/test convenience)
app.get("/test-voices", async (req, res) => {
  const MURF_API_KEY = process.env.MURF_API_KEY;
  const testVoices = [
    "en-IN-nikhil", "en-IN-priya", "en-IN-aarav", "en-IN-rohan",
    "hi-IN-aarav",  "hi-IN-aman",  "hi-IN-karan",
    "kn-IN-rajesh", "kn-IN-julia", "kn-IN-maverick",
    "ta-IN-iniya",  "ta-IN-murali",
    "te-IN-anand",  "te-IN-josie",
    "bn-IN-abhik",  "mr-IN-rujuta",
  ];

  const results = [];
  for (const voiceId of testVoices) {
    try {
      const r = await fetch("https://api.murf.ai/v1/speech/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-key": MURF_API_KEY },
        body: JSON.stringify({ voiceId, text: "Hello", format: "MP3" }),
      });
      const d = await r.json();
      results.push({ voiceId, status: r.ok ? "✅ WORKS" : "❌ " + d.error_message });
    } catch (e) {
      results.push({ voiceId, status: "❌ " + e.message });
    }
  }
  res.json(results);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`VidyaVoice backend running on port ${PORT}`));