import express from "express";
import { textToSpeech } from "../services/murf.js";
import { cleanForTTS } from "../utils/helpers.js";

const router = express.Router();

router.post("/", async (req, res) => {
  const { text, language } = req.body;
  if (!text) return res.status(400).json({ error: "text is required" });

  const tryWithRetry = async () => {
    try {
      return await textToSpeech(cleanForTTS(text), language || "english");
    } catch (err) {
      if (err.message.includes("408") || err.message.includes("timeout")) {
        console.log("Murf timeout, retrying once...");
        await new Promise(r => setTimeout(r, 1000));
        return await textToSpeech(cleanForTTS(text), language || "english");
      }
      throw err;
    }
  };

  try {
    const audioUrl = await tryWithRetry();
    res.json({ audioUrl });
  } catch (err) {
    console.error("Speak error:", err);
    // Return null instead of error so frontend falls back to browser TTS
    res.json({ audioUrl: null, error: err.message });
  }
});

export default router;
