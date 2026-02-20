import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { useNavigate, useSearchParams } from "react-router-dom"
import Sentiment from "sentiment"
import { buildSystemPrompt, streamChat } from "../utils/ollamaClient.js"
import { speak, stopSpeaking } from "../utils/ttsClient.js"
import {
  getAllSessions,
  getUser,
  saveFullSession,
  saveSessionSummary,
  updateSessionName,
} from "../store/memoryStore.js"
import { CONFIG } from "../config.js"

const dotTransition = {
  duration: 0.9,
  repeat: Infinity,
  ease: "easeInOut",
}

const sentiment = new Sentiment()
const connectionErrorMessage =
  "Sanctuary can't connect right now. Make sure Ollama is running on your computer, then refresh the page."

const DEMO_MODE = true
const demoMessages = [
  {
    id: "demo-1",
    role: "assistant",
    content: "Hi Maya. I'm here with you. What feels most present today?",
  },
  {
    id: "demo-2",
    role: "user",
    content: "I'm carrying a lot from work and it feels heavy.",
  },
  {
    id: "demo-3",
    role: "assistant",
    content:
      "That sounds exhausting. Do you want to share what's weighing on you the most?",
  },
  {
    id: "demo-4",
    role: "user",
    content: "Deadlines keep piling up and I'm worried I'll miss something.",
  },
  {
    id: "demo-5",
    role: "assistant",
    content:
      "It's a lot to hold alone. What would feel like a small relief right now?",
  },
]

const buildGreeting = (name, idFactory = () => Date.now()) => ({
  id: idFactory(),
  role: "assistant",
  content: `Hello ${name}, I'm glad you're here. How are you feeling today?`,
})

export default function Chat() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [messages, setMessages] = useState(() =>
    DEMO_MODE ? demoMessages : [],
  )
  const [inputText, setInputText] = useState("")
  const [isThinking, setIsThinking] = useState(DEMO_MODE)
  const [isMicActive, setIsMicActive] = useState(false)
  const [toast, setToast] = useState("")
  const [connectionError, setConnectionError] = useState(false)
  const [chatTint, setChatTint] = useState(null)
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true)
  const [isFullVoice, setIsFullVoice] = useState(false)
  const [userName, setUserName] = useState("there")

  const bottomRef = useRef(null)
  const messagesRef = useRef([])
  const systemPromptRef = useRef({ role: "system", content: "" })
  const recognitionRef = useRef(null)
  const responseRef = useRef("")
  const currentAudioRef = useRef(null)
  const lastInputSourceRef = useRef("text")

  const generateId = () =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    const stored = localStorage.getItem("sanctuary_voice")
    if (stored === "false") {
      setIsVoiceEnabled(false)
    }
    const storedFull = localStorage.getItem("sanctuary_voice_full")
    if (storedFull === "true") {
      setIsFullVoice(true)
      if (stored === "false") {
        setIsVoiceEnabled(true)
        localStorage.setItem("sanctuary_voice", "true")
      }
    }

    if (DEMO_MODE) {
      const demoUser = getUser()
      setUserName(demoUser?.name || "there")
      return
    }

    const user = getUser()
    if (!user) {
      navigate("/", { replace: true })
      return
    }

    systemPromptRef.current = {
      role: "system",
      content: buildSystemPrompt(),
    }

    const name = user?.name || "there"
    setUserName(name)

    const sessionIdParam = searchParams.get("sessionId")
    if (sessionIdParam) {
      const sessions = getAllSessions()
      const match = sessions.find(
        (session) => session.id === Number(sessionIdParam),
      )
      if (match) {
        const restored = match.messages.map((message, index) => ({
          id: `${match.id}-${index}`,
          role: message.role,
          content: message.content,
        }))
        const divider = {
          id: `divider-${match.id}`,
          role: "divider",
          content: "— previous messages —",
        }
        setMessages(restored.length ? [...restored, divider] : [])
        return
      }
    }

    const timer = setTimeout(() => {
      setMessages([buildGreeting(name, generateId)])
    }, 500)

    return () => clearTimeout(timer)
  }, [navigate, searchParams])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length, isThinking])

  const showToast = (text) => {
    setToast(text)
    setTimeout(() => setToast(""), 2500)
  }

  const autoNameSession = async (sessionId, sessionMessages) => {
    if (!sessionId) return
    const userSnippets = sessionMessages
      .filter((message) => message.role === "user")
      .slice(0, 3)
      .map((message) => message.content)
      .join(" ")
      .trim()
    if (!userSnippets) return

    try {
      const response = await fetch(`${CONFIG.OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: CONFIG.DEFAULT_MODEL,
          messages: [
            {
              role: "user",
              content:
                "In 4 words or less, give a simple title to this conversation based on these messages: " +
                userSnippets +
                ". Reply with ONLY the title, no quotes, no punctuation.",
            },
          ],
          stream: false,
        }),
      })

      if (!response.ok) return
      const data = await response.json()
      const title = data?.message?.content?.trim()
      if (title) {
        updateSessionName(sessionId, title)
      }
    } catch {
      // silent
    }
  }

  const handleSend = async (overrideText, source = "text") => {
    const text = (overrideText ?? inputText).trim()
    if (!text || isThinking) return
    lastInputSourceRef.current = source

    const sentimentScore = sentiment.analyze(text).score
    if (sentimentScore < -2) {
      setChatTint("#D4E8F5")
    } else if (sentimentScore > 1) {
      setChatTint("#FDE8D8")
    } else {
      setChatTint(null)
    }

    const userMessage = {
      id: generateId(),
      role: "user",
      content: text,
    }

    const aiId = generateId()

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: aiId, role: "assistant", content: "" },
    ])

    setInputText("")
    setIsThinking(true)
    responseRef.current = ""

    const history = [
      systemPromptRef.current,
      ...messagesRef.current.filter((message) => message.role !== "divider"),
      userMessage,
    ].map((message) => ({ role: message.role, content: message.content }))

    await streamChat(
      history,
      (chunk) => {
        responseRef.current += chunk
        setMessages((prev) =>
          prev.map((message) =>
            message.id === aiId
              ? { ...message, content: message.content + chunk }
              : message,
          ),
        )
      },
      () => {
        setIsThinking(false)
        if (
          isVoiceEnabled &&
          (isFullVoice || lastInputSourceRef.current === "voice")
        ) {
          speak(
            responseRef.current,
            () => console.log("speaking..."),
            () => console.log("done speaking"),
            (err) => console.warn(err),
          ).then((audio) => {
            currentAudioRef.current = audio
          })
        }
      },
      (errorMessage) => {
        setIsThinking(false)
        setConnectionError(true)
        setMessages((prev) => {
          const updated = prev.map((message) =>
            message.id === aiId
              ? { ...message, content: errorMessage }
              : message,
          )
          const hasAi = updated.some((message) => message.id === aiId)
          if (hasAi) return updated
          return [...updated, { id: aiId, role: "assistant", content: errorMessage }]
        })
      },
    )
  }

  const initRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return null
    if (recognitionRef.current) return recognitionRef.current

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = "en-US"

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      handleSend(transcript, "voice")
    }

    recognition.onerror = (event) => {
      console.error("Speech error:", event.error)
      setIsMicActive(false)
    }

    recognition.onend = () => {
      setIsMicActive(false)
    }

    recognitionRef.current = recognition
    return recognition
  }

  const toggleMic = () => {
    const recognition = initRecognition()
    if (!recognition) {
      showToast("Voice not supported in this browser")
      return
    }

    if (isMicActive) {
      recognition.stop()
      setIsMicActive(false)
      return
    }

    setIsMicActive(true)
    recognition.start()
  }

  const handleEndSession = () => {
    stopSpeaking(currentAudioRef)
    const sessionMessages = messagesRef.current
      .filter(
        (message) => message.role === "user" || message.role === "assistant",
      )
      .map((message) => ({ role: message.role, content: message.content }))
    if (sessionMessages.length) {
      const sessionId = saveFullSession(sessionMessages)
      autoNameSession(sessionId, sessionMessages)
    }
    const recent = messagesRef.current
      .filter(
        (message) => message.role === "user" || message.role === "assistant",
      )
      .slice(-6)
    const summary = recent
      .map((message) => message.content)
      .join(" ")
      .slice(0, 200)
      .trim()
    if (summary) {
      saveSessionSummary(summary)
    }
    navigate("/post-session")
  }

  const handleNewChat = () => {
    stopSpeaking(currentAudioRef)
    const sessionMessages = messagesRef.current
      .filter(
        (message) => message.role === "user" || message.role === "assistant",
      )
      .map((message) => ({ role: message.role, content: message.content }))
    if (sessionMessages.length) {
      const sessionId = saveFullSession(sessionMessages)
      autoNameSession(sessionId, sessionMessages)
    }
    setMessages([buildGreeting(userName, generateId)])
    setChatTint(null)
    setIsThinking(false)
    responseRef.current = ""
    setSearchParams({})
  }

  const toggleVoice = () => {
    setIsVoiceEnabled((prev) => {
      const next = !prev
      localStorage.setItem("sanctuary_voice", String(next))
      if (!next) {
        stopSpeaking(currentAudioRef)
        setIsFullVoice(false)
        localStorage.setItem("sanctuary_voice_full", "false")
      }
      return next
    })
  }

  const toggleFullVoice = () => {
    setIsFullVoice((prev) => {
      const next = !prev
      localStorage.setItem("sanctuary_voice_full", String(next))
      if (next && !isVoiceEnabled) {
        setIsVoiceEnabled(true)
        localStorage.setItem("sanctuary_voice", "true")
      }
      return next
    })
  }

  return (
    <div
      className="min-h-screen"
      style={{
        "--chat-tint": chatTint || undefined,
        background:
          "linear-gradient(135deg, #EDE7F6 0%, var(--chat-tint, #FDF6EC) 100%)",
        transition: "background 1.5s ease",
      }}
    >
      <style>{`
        @keyframes thinkingDot {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.4); }
        }
        @keyframes micPulse {
          0% { box-shadow: 0 0 0 0 rgba(234, 76, 76, 0.45); }
          70% { box-shadow: 0 0 0 14px rgba(234, 76, 76, 0); }
          100% { box-shadow: 0 0 0 0 rgba(234, 76, 76, 0); }
        }
      `}</style>

      <div
        className="fixed top-0 z-10 flex items-center justify-between px-5"
        style={{
          width: "100%",
          maxWidth: 480,
          left: "50%",
          transform: "translateX(-50%)",
          height: "calc(60px + env(safe-area-inset-top))",
          paddingTop: "env(safe-area-inset-top)",
          background: "rgba(255,255,255,0.7)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(201,184,232,0.2)",
        }}
      >
        <button className="text-xs text-[#9B8EA8]" onClick={handleEndSession}>
          ← End Session
        </button>
        <span className="text-sm text-[#9B8EA8]">Sanctuary</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-full px-3 py-1 text-xs text-[#2D2D2D]"
            style={{ background: "rgba(201,184,232,0.4)" }}
          >
            New Chat
          </button>
          <button
            type="button"
            onClick={toggleFullVoice}
            className="rounded-full px-3 py-1 text-xs text-[#2D2D2D]"
            style={{
              background: isFullVoice
                ? "linear-gradient(135deg, #C9B8E8, #E8A0A0)"
                : "rgba(201,184,232,0.2)",
              color: isFullVoice ? "#ffffff" : "#2D2D2D",
            }}
          >
            {isFullVoice ? "Voice: Full" : "Voice: Auto"}
          </button>
          <button
            type="button"
            onClick={toggleVoice}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-sm text-[#9B8EA8]"
            aria-label="Toggle voice"
          >
            {isVoiceEnabled ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      <div className="mx-auto flex min-h-screen max-w-[480px] flex-col px-5">
        <div className="flex-1 overflow-y-auto pb-[110px] pt-[90px]">
          <div className="space-y-4">
            {messages.map((message) => {
              if (message.role === "divider") {
                return (
                  <div
                    key={message.id}
                    className="text-center text-[0.75rem] text-[#9B8EA8]"
                  >
                    {message.content}
                  </div>
                )
              }
              const isAI = message.role === "assistant"
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, x: isAI ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className={isAI ? "flex justify-start" : "flex justify-end"}
                >
                  <div
                    className="max-w-[75%] px-[18px] py-[14px] text-[0.95rem] leading-[1.6]"
                    style={{
                      background: isAI ? "#C9B8E8" : "#FFFFFF",
                      color: "#2D2D2D",
                      borderRadius: isAI
                        ? "20px 20px 20px 4px"
                        : "20px 20px 4px 20px",
                      border: isAI ? "none" : "1.5px solid #E8E0F5",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                    }}
                  >
                    {message.content}
                  </div>
                </motion.div>
              )
            })}

            {isThinking ? (
              <div className="flex justify-start">
                <div
                  className="flex items-center gap-2 px-[14px] py-[10px]"
                  style={{
                    background: "#C9B8E8",
                    borderRadius: "20px 20px 20px 4px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                  }}
                >
                  {[0, 1, 2].map((index) => (
                    <span
                      key={`dot-${index}`}
                      className="inline-block h-2 w-2 rounded-full"
                      style={{
                        background: "#9B8EA8",
                        animation: "thinkingDot 0.9s ease-in-out infinite",
                        animationDelay: `${index * 0.15}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div ref={bottomRef} />
          </div>
        </div>
      </div>

      <div
        className="fixed bottom-0 z-10 flex items-center gap-3 px-4"
        style={{
          width: "100%",
          maxWidth: 480,
          left: "50%",
          transform: "translateX(-50%)",
          height: "calc(70px + env(safe-area-inset-bottom))",
          paddingBottom: "calc(16px + env(safe-area-inset-bottom))",
          background: "rgba(255,255,255,0.7)",
          backdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(201,184,232,0.2)",
        }}
      >
        <button
          type="button"
          onClick={toggleMic}
          className="flex h-11 w-11 items-center justify-center rounded-full"
          style={{
            background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
            color: "#fff",
            border: "none",
            boxShadow: isMicActive ? "0 0 0 0 rgba(234, 76, 76, 0.45)" : "none",
            animation: isMicActive ? "micPulse 1.3s infinite" : "none",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </button>

        <input
          type="text"
          placeholder="Say something..."
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              handleSend()
            }
          }}
          className="flex-1 rounded-[24px] border border-[#E8E0F5] bg-white/80 px-[18px] py-[12px] text-[0.95rem] outline-none"
          style={{ borderWidth: "1.5px" }}
        />

        <button
          type="button"
          onClick={() => handleSend()}
          className="flex h-11 w-11 items-center justify-center rounded-full"
          style={{
            background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
            color: "#fff",
            border: "none",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>

      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white/80 px-4 py-2 text-xs text-[#9B8EA8] shadow-md backdrop-blur">
          {toast}
        </div>
      ) : null}

      {connectionError ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-white/80 px-6 text-center backdrop-blur">
          <div className="w-full max-w-md rounded-[20px] bg-white/90 p-8 shadow-xl">
            <p className="text-base text-[#2D2D2D]">
              {connectionErrorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-[20px] px-6 py-3 text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)" }}
            >
              Refresh
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
