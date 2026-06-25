import express from "express";
import { generateChatResponse } from "../services/groq.js";
import { textToSpeech } from "../services/murf.js";
import { cleanForTTS } from "../utils/helpers.js";

const router = express.Router();

router.post("/", async (req, res) => {
  const { message, history } = req.body;
  if (!message) return res.status(400).json({ error: "message is required" });

  try {
    const tutorText = await generateChatResponse(message, history);

    // Try Murf TTS — return null audioUrl if it fails (frontend uses browser TTS fallback)
    let audioUrl = null;
    try {
      const ttsText = cleanForTTS(tutorText);
      audioUrl = await textToSpeech(ttsText, "english");
    } catch (murfErr) {
      if (murfErr.message.includes("408") || murfErr.message.includes("timeout")) {
        try {
          const short = cleanForTTS(tutorText);
          let cut = '', count = 0;
          for (let i = 0; i < short.length; i++) {
            cut += short[i];
            if (['.','!','?','।'].includes(short[i])) {
              count++;
              if (count >= 3) break;
            }
          }
          audioUrl = await textToSpeech(cut.trim(), "english");
        } catch (e) {
          console.warn("Murf TTS retry also failed:", e.message);
        }
      } else {
        console.warn("Murf TTS failed, returning text only:", murfErr.message);
      }
    }

    res.json({ text: tutorText, audioUrl });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
