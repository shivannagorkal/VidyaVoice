/**
 * Speaks the given text using the browser's local Web Speech API (SpeechSynthesis).
 * @param {string} text 
 * @param {function} onEnd callback triggered when speech ends or errors out
 */
export function speakWithBrowser(text, onEnd) {
  if (!window.speechSynthesis) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang  = "en-IN";
  utter.rate  = 0.95;
  utter.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const indianVoice = voices.find(v => v.lang === "en-IN") ||
                      voices.find(v => v.lang.startsWith("en"));
  if (indianVoice) utter.voice = indianVoice;
  utter.onend   = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}
