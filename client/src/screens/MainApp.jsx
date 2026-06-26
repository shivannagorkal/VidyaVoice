import { useState, useRef, useEffect } from "react";
import UserAvatar from "../components/UserAvatar";
import { sendChatMessage, generateTtsAudio } from "../services/chatService";
import { speakWithBrowser } from "../utils/tts";
import { useAuth } from "../context/AuthContext";

// ── Simple Markdown Renderer for Bot Bubbles ───────────────────────────
function renderMarkdown(text) {
  if (!text) return "";
  const lines = text.split("\n");
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i++;
      continue;
    }

    // Collect consecutive bullet lines into a list
    if (line.trim().startsWith("- ") || line.trim().startsWith("• ")) {
      const items = [];
      while (i < lines.length && (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("• "))) {
        items.push(lines[i].trim().replace(/^[-•]\s/, ""));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="md-list">
          {items.map((item, j) => (
            <li key={j} dangerouslySetInnerHTML={{ __html: inlineParse(item) }} />
          ))}
        </ul>
      );
      continue;
    }

    elements.push(
      <p key={`p-${i}`} dangerouslySetInnerHTML={{ __html: inlineParse(line.trim()) }} />
    );
    i++;
  }

  return elements;
}

function inlineParse(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

export default function MainApp() {
  const { user } = useAuth();
  
  // ── Session States (Multiple Chat History) ───────────────────────────
  const [chats, setChats] = useState(() => {
    const saved = localStorage.getItem("vidya_chats");
    return saved ? JSON.parse(saved) : [{ id: "default", title: "New Chat", messages: [] }];
  });
  
  const [activeChatId, setActiveChatId] = useState(() => {
    const saved = localStorage.getItem("vidya_chats");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed[0].id;
    }
    return "default";
  });

  const [listening, setListening]   = useState(false);
  const [speaking, setSpeaking]     = useState(false);
  const [status, setStatus]         = useState("idle");
  const [error, setError]           = useState(null);
  const [textInput, setTextInput]   = useState("");
  const [ttsMode, setTtsMode]       = useState("murf");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const recognitionRef   = useRef(null);
  const audioRef         = useRef(new Audio());
  const activeRecRef     = useRef(null);
  const silenceTimerRef  = useRef(null);
  const lastInterimRef   = useRef("");
  const handleMessageRef = useRef(null);
  const chatBottomRef    = useRef(null);

  const activeChat = chats.find(c => c.id === activeChatId) || chats[0] || { id: "default", title: "New Chat", messages: [] };
  const messages = activeChat.messages;

  useEffect(() => {
    handleMessageRef.current = handleUserMessage;
  });

  // Save chats to localStorage on changes
  useEffect(() => {
    localStorage.setItem("vidya_chats", JSON.stringify(chats));
  }, [chats]);

  // Preload browser voices
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", () =>
      window.speechSynthesis.getVoices()
    );
  }, []);

  // Auto-scroll chat body
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeChatId]);

  // Initialize Speech Recognition API
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    function createRecognition() {
      const rec = new SR();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "en-IN";
      rec.onresult = (e) => {
        const interim = Array.from(e.results).map(r => r[0].transcript).join("");
        lastInterimRef.current = interim;
        
        updateActiveChatMessages(prev => {
          const updated = [...prev];
          const last = updated.length - 1;
          if (last >= 0 && updated[last].role === "user-interim") {
            updated[last] = { role: "user-interim", text: interim };
          } else {
            updated.push({ role: "user-interim", text: interim });
          }
          return updated;
        });

        if (e.results[e.results.length - 1].isFinal) {
          clearTimeout(silenceTimerRef.current);
          rec.stop();
          if (interim.trim()) handleMessageRef.current(interim.trim());
          return;
        }

        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const text = lastInterimRef.current.trim();
          rec.stop();
          if (text) handleMessageRef.current(text);
        }, 2000);
      };

      rec.onerror = (e) => {
        clearTimeout(silenceTimerRef.current);
        setListening(false);
        setStatus("idle");
        if (e.error !== "no-speech" && e.error !== "aborted") {
          setError("Mic error: " + e.error);
        }
      };

      rec.onend = () => {
        clearTimeout(silenceTimerRef.current);
        setListening(false);
        const text = lastInterimRef.current.trim();
        if (text) {
          lastInterimRef.current = "";
          handleMessageRef.current(text);
        }
      };

      return rec;
    }
    recognitionRef.current = { createRecognition };
  }, [activeChatId]);

  // Helper to update active chat session messages
  const updateActiveChatMessages = (updater) => {
    setChats(prev => prev.map(chat => {
      if (chat.id === activeChatId) {
        const newMessages = typeof updater === "function" ? updater(chat.messages) : updater;
        return { ...chat, messages: newMessages };
      }
      return chat;
    }));
  };

  // ── TTS engine ────────────────────────────────────────────────────────
  async function speak(text, { forceBrowser = false } = {}) {
    setSpeaking(true);
    setStatus("speaking");
    const done = () => {
      setSpeaking(false);
      setStatus("idle");
    };

    if (forceBrowser || ttsMode === "browser") {
      speakWithBrowser(text, done);
      return;
    }

    try {
      const data = await generateTtsAudio(text);
      if (data.audioUrl) {
        audioRef.current.src = data.audioUrl;
        audioRef.current.play();
        audioRef.current.onended = done;
        audioRef.current.onerror = () => speakWithBrowser(text, done);
      } else {
        setTtsMode("browser");
        speakWithBrowser(text, done);
      }
    } catch (err) {
      console.warn("Murf failed, using browser TTS:", err.message);
      setTtsMode("browser");
      speakWithBrowser(text, done);
    }
  }

  // ── Session controls ──────────────────────────────────────────────────
  const createNewChat = () => {
    const newId = Date.now().toString();
    const newChat = { id: newId, title: "New Chat", messages: [] };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newId);
    setStatus("idle");
    setError(null);
    setSidebarOpen(false);
  };

  const deleteChat = (chatId, e) => {
    e.stopPropagation();
    setChats(prev => {
      const filtered = prev.filter(c => c.id !== chatId);
      if (filtered.length === 0) {
        return [{ id: "default", title: "New Chat", messages: [] }];
      }
      return filtered;
    });
    if (activeChatId === chatId) {
      setActiveChatId("default");
    }
  };

  // ── Message Handlers ──────────────────────────────────────────────────
  function toggleListening() {
    if (speaking) return;
    setError(null);
    if (listening) {
      clearTimeout(silenceTimerRef.current);
      activeRecRef.current?.stop();
      setListening(false);
      setStatus("idle");
      return;
    }
    if (!recognitionRef.current) {
      setError("Voice not supported. Use the text box below.");
      return;
    }
    lastInterimRef.current = "";
    const rec = recognitionRef.current.createRecognition();
    activeRecRef.current = rec;
    try {
      rec.start();
      setListening(true);
      setStatus("listening");
    } catch (err) {
      setError("Could not start mic. Please try again.");
    }
  }

  function handleTextSubmit(e) {
    e.preventDefault();
    const msg = textInput.trim();
    if (!msg || status === "thinking" || status === "speaking") return;
    setTextInput("");
    handleUserMessage(msg);
  }

  async function handleUserMessage(text) {
    if (!text) return;
    lastInterimRef.current = "";
    setListening(false);
    
    // Add user message
    updateActiveChatMessages(prev => [
      ...prev.filter(m => m.role !== "user-interim"),
      { role: "user", text }
    ]);
    
    setStatus("thinking");
    
    // Fetch API payload context
    const currentChat = chats.find(c => c.id === activeChatId) || activeChat;
    const msgs = currentChat.messages.slice(-8).map(m => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text,
    }));

    try {
      const data = await sendChatMessage(text, null, msgs);
      const tutorMsg = { role: "tutor", text: data.text };
      
      updateActiveChatMessages(prev => [...prev, tutorMsg]);
      
      // Auto-rename chat from "New Chat" to first 5 words of user input
      setChats(prev => prev.map(chat => {
        if (chat.id === activeChatId && (chat.title === "New Chat" || chat.title === "Today's Chat")) {
          const newTitle = text.split(" ").slice(0, 5).join(" ") + (text.split(" ").length > 5 ? "..." : "");
          return { ...chat, title: newTitle };
        }
        return chat;
      }));
      
      await speak(data.text);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
      setStatus("idle");
    }
  }

  const busy = status === "thinking" || status === "speaking";

  return (
    <div className="main-layout">
      <div className="bg-orb orb1" />
      <div className="bg-orb orb2" />
      <div className="bg-orb orb3" />

      {/* ── Left Sidebar (ChatGPT Style) ─────────────────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-title">
              <span className="logo-v">V</span>
              <span className="logo-text">VidyaVoice</span>
            </div>
            <div className="subtitle">Intelligence Refined</div>
          </div>
          <button className="new-chat-btn" onClick={createNewChat}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Chat
          </button>
        </div>

        {/* Dynamic chat history sessions list */}
        <div className="sessions-list">
          <div className="session-group">
            <div className="session-group-label">Today's Chats</div>
            {chats.map(chat => (
              <button
                key={chat.id}
                className={`session-item ${chat.id === activeChatId ? "active" : ""}`}
                onClick={() => {
                  setActiveChatId(chat.id);
                  setSidebarOpen(false);
                }}
              >
                <svg className="session-item-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span className="session-item-title">{chat.title}</span>
                {chats.length > 1 && (
                  <span 
                    onClick={(e) => deleteChat(chat.id, e)} 
                    style={{ fontSize: "14px", marginLeft: "auto", opacity: 0.5, cursor: "pointer", display: "flex", alignItems: "center" }}
                    title="Delete Chat"
                  >
                    ×
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-footer">
          <button 
            className="footer-btn" 
            onClick={() => setTtsMode(m => m === "murf" ? "browser" : "murf")}
            title="Switch TTS voice source engine"
          >
            <span className="footer-btn-icon">🎙️</span>
            <span>{ttsMode === "murf" ? "Voice: Murf" : "Voice: Browser"}</span>
          </button>
          
          <UserAvatar />
        </div>
      </aside>

      {/* Mobile background tap-out overlay */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9 }}
        />
      )}

      {/* ── Right Main Workspace (Claude Style) ─────────────────────────── */}
      <main className="main-chat-container">
        <header className="main-chat-header">
          <div className="chat-header-actions">
            <button className="menu-toggle-btn" onClick={() => setSidebarOpen(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--cream)" }}>
              {activeChat.title === "New Chat" ? "VidyaVoice Assistant" : activeChat.title}
            </span>
          </div>
        </header>

        {/* ── Chat Stream vs. Suggestion Cards landing page ───────────────── */}
        {messages.length === 0 ? (
          <div className="chat-landing">
            <h1 className="welcome-title">
              Hello, <span>{user?.name || "Student"}</span> 👋
            </h1>
            
            <div className="suggestions-grid">
              <div className="suggestion-card" onClick={() => handleUserMessage("Explain quantum physics in simple terms.")}>
                <div className="suggestion-card-header">
                  <span className="suggestion-card-icon">🔬</span>
                  <span>Learn</span>
                </div>
                <div className="suggestion-card-text">Explain quantum physics in simple terms.</div>
              </div>
              
              <div className="suggestion-card" onClick={() => handleUserMessage("Write a Python script to automate file organization.")}>
                <div className="suggestion-card-header">
                  <span className="suggestion-card-icon">💻</span>
                  <span>Code</span>
                </div>
                <div className="suggestion-card-text">Write a Python script to automate file organization.</div>
              </div>

              <div className="suggestion-card" onClick={() => handleUserMessage("Draft a professional email for a project delay.")}>
                <div className="suggestion-card-header">
                  <span className="suggestion-card-icon">✍️</span>
                  <span>Create</span>
                </div>
                <div className="suggestion-card-text">Draft a professional email for a project delay.</div>
              </div>

              <div className="suggestion-card" onClick={() => handleUserMessage("Review this dataset for anomalies and explain how to parse it.")}>
                <div className="suggestion-card-header">
                  <span className="suggestion-card-icon">📊</span>
                  <span>Analyze</span>
                </div>
                <div className="suggestion-card-text">Review this dataset for anomalies.</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-messages-area">
            <div className="chat-messages-wrapper">
              {messages.map((msg, idx) => (
                <div key={idx} className={`msg-container ${msg.role === "user" ? "user-message" : "ai-message"}`}>
                  {msg.role !== "user" && (
                    <div className="msg-avatar msg-avatar-ai">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2a10 10 0 0 1 10 10v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4A10 10 0 0 1 12 2z" />
                        <circle cx="8" cy="13" r="1.5" />
                        <circle cx="16" cy="13" r="1.5" />
                      </svg>
                    </div>
                  )}
                  
                  <div className="msg-body-wrapper">
                    <div className="msg-content">
                      {msg.role === "tutor" ? renderMarkdown(msg.text) : msg.text}
                    </div>
                    {msg.role === "tutor" && (
                      <div className="msg-tts-row">
                        <button 
                          className="speak-btn"
                          onClick={() => speak(msg.text)}
                          title="Read aloud"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {status === "thinking" && (
                <div className="msg-container ai-message">
                  <div className="msg-avatar msg-avatar-ai">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 2a10 10 0 0 1 10 10v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4A10 10 0 0 1 12 2z" />
                      <circle cx="8" cy="13" r="1.5" />
                      <circle cx="16" cy="13" r="1.5" />
                    </svg>
                  </div>
                  <div className="msg-body-wrapper">
                    <div className="msg-content" style={{ padding: "12px 18px" }}>
                      <div className="typing-dots"><span /><span /><span /></div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={chatBottomRef} />
            </div>
          </div>
        )}

        {/* ── Bottom Input Row (ChatGPT Integrated search bar layout) ─────── */}
        <div className="chat-input-area">
          <div className="chat-input-wrapper">
            {error && <div className="error-pill" style={{ marginBottom: "8px" }}>{error}</div>}
            
            <form onSubmit={handleTextSubmit} className="input-container">
              <button type="button" className="attach-btn" title="Attach file (mock)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
              </button>

              <input
                className="chat-textarea"
                type="text"
                placeholder={listening ? "Listening..." : "Message VidyaVoice..."}
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                disabled={busy}
              />

              <div className="input-actions">
                <button
                  type="button"
                  className={`compact-voice-btn ${listening ? "listening" : ""} ${speaking ? "speaking" : ""} ${status === "thinking" ? "thinking" : ""}`}
                  onClick={toggleListening}
                  disabled={status === "thinking" || status === "speaking"}
                  title={listening ? "Stop listening" : "Start speaking"}
                >
                  {listening ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : speaking ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M11 5L6 9H2v6h4l5 4V5z" />
                      <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
                    </svg>
                  ) : status === "thinking" ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="3" opacity="0.5" />
                      <circle cx="5" cy="12" r="2" opacity="0.8" />
                      <circle cx="19" cy="12" r="2" opacity="0.3" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
                    </svg>
                  )}
                </button>

                <button
                  className="compact-send-btn"
                  type="submit"
                  disabled={busy || !textInput.trim()}
                  title="Send message"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </div>
            </form>

            <div className="chat-disclaimer">
              AI can make mistakes. Verify important info.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
