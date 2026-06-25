import { apiClient } from "./apiClient";

/**
 * Sends a chat message to the tutor backend API.
 * @param {string} text 
 * @param {object} session 
 * @param {Array} history 
 * @returns {Promise<object>} response object containing the tutor's reply text
 */
export async function sendChatMessage(text, session, history) {
  const res = await apiClient("/api/chat", {
    method: "POST",
    body: JSON.stringify({
      message: text,
      subject: session.subject,
      level: session.level,
      levelLabel: session.levelLabel,
      mode: session.mode,
      history: history,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to get chat response");
  }
  return data;
}

/**
 * Contacts the backend speak API to generate Murf TTS audio.
 * @param {string} text 
 * @returns {Promise<object>} response object containing the audio URL
 */
export async function generateTtsAudio(text) {
  const res = await apiClient("/api/speak", {
    method: "POST",
    body: JSON.stringify({ text, language: "english" }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to generate TTS audio");
  }
  return data;
}
