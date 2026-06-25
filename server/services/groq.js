import { buildSystemPrompt } from "../utils/helpers.js";

/**
 * Sends messages history payload to Groq Cloud LLM endpoint to generate chat answers.
 * @param {string} message 
 * @param {Array} history 
 * @returns {Promise<string>} text response from Groq
 */
export async function generateChatResponse(message, history) {
  const GROQ_KEY = process.env.GROQ_API_KEY;
  if (!GROQ_KEY) throw new Error("GROQ_API_KEY not set in .env");

  const sysPrompt = buildSystemPrompt();

  const groqHistory = (history || []).slice(-6).map(m => ({
    role: m.role === "user" ? "user" : "assistant",
    content: m.text || m.content,
  }));

  const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      max_tokens: 800,
      temperature: 0.7,
      messages: [
        { role: "system", content: sysPrompt },
        ...groqHistory,
        { role: "user", content: message },
      ],
    }),
  });

  const groqData = await groqRes.json();
  if (!groqRes.ok) throw new Error(JSON.stringify(groqData));

  let tutorText = groqData.choices[0].message.content.trim();
  const finishReason = groqData.choices[0].finish_reason;

  if (finishReason === "length") {
    const lastPunct = Math.max(
      tutorText.lastIndexOf("."),
      tutorText.lastIndexOf("?"),
      tutorText.lastIndexOf("!"),
      tutorText.lastIndexOf("।"),
      tutorText.lastIndexOf("॥")
    );
    if (lastPunct > tutorText.length * 0.4) {
      tutorText = tutorText.substring(0, lastPunct + 1).trim();
    }
  }

  return tutorText;
}
