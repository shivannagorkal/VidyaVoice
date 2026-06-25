import { cleanForTTS } from "../utils/helpers.js";

/**
 * Contacts the Murf TTS generation API to return raw audio file URLs.
 * @param {string} text 
 * @param {string} language 
 * @returns {Promise<string>} audio URL
 */
export async function textToSpeech(text, language) {
  const MURF_API_KEY = process.env.MURF_API_KEY;
  if (!MURF_API_KEY) throw new Error("MURF_API_KEY not set");

  const voiceMap = {
    english:  "en-IN-rohan",
    hinglish: "en-IN-rohan",
    tamil:    "ta-IN-iniya",
    bengali:  "bn-IN-abhik",
    hindi:    "en-IN-rohan",
    telugu:   "en-IN-rohan",
    kannada:  "en-IN-rohan",
    marathi:  "en-IN-rohan",
  };

  const voiceId = voiceMap[language] || "en-IN-rohan";

  const tryVoice = async (vid) => {
    const response = await fetch("https://api.murf.ai/v1/speech/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": MURF_API_KEY,
      },
      body: JSON.stringify({
        voiceId: vid,
        text: cleanForTTS(text),
        format: "MP3",
        sampleRate: 24000,
        speed: 0,
        pitch: 0,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Murf API error: ${err}`);
    }

    const data = await response.json();
    const audioUrl = data.audioFile || data.audio_file || data.url || data.audioUrl;
    if (!audioUrl) throw new Error("No audio URL in response: " + JSON.stringify(data));
    return audioUrl;
  };

  try {
    return await tryVoice(voiceId);
  } catch (err) {
    if (err.message.includes("Invalid voice_id") && voiceId !== "en-IN-rohan") {
      console.warn(`Voice ${voiceId} not available, falling back to en-IN-rohan`);
      return await tryVoice("en-IN-rohan");
    }
    throw err;
  }
}
