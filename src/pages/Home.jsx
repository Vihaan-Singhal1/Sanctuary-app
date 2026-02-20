import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import {
  clearAll,
  deleteSession,
  getAllSessions,
  getMoodRatings,
  getUser,
  isFirstTime,
  saveUser,
  updateSessionName,
} from "../store/memoryStore.js"
import { CONFIG } from "../config.js"

const moodColors = {
  1: "#B0C4DE",
  2: "#C3B1E1",
  3: "#F0D9B5",
  4: "#B5D5C5",
  5: "#FFD6A5",
}

const voiceOptions = [
  { id: "af_sarah", label: "Sarah" },
  { id: "af_bella", label: "Bella" },
  { id: "bf_emma", label: "Emma" },
  { id: "af_nicole", label: "Nicole" },
]

const DEMO_MODE = true
const demoMoodEntries = [
  { score: 5 },
  { score: 4 },
  { score: 3 },
  { score: 2 },
  { score: 4 },
  { score: 5 },
]
const demoSessions = [
  {
    id: "demo-1",
    name: "Processing work stress",
    dateLabel: "Feb 18",
    messageCount: 4,
  },
  {
    id: "demo-2",
    name: "Feeling overwhelmed",
    dateLabel: "Feb 19",
    messageCount: 7,
  },
]

export default function Home() {
  const navigate = useNavigate()
  const [firstTime] = useState(() => isFirstTime())
  const [name, setName] = useState("")
  const [about, setAbout] = useState("")
  const [error, setError] = useState("")
  const [sessions, setSessions] = useState([])
  const [userProfile, setUserProfile] = useState(() => getUser())
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profileName, setProfileName] = useState("")
  const [profileAbout, setProfileAbout] = useState("")
  const [confirmClear, setConfirmClear] = useState(false)
  const [editingSessionId, setEditingSessionId] = useState(null)
  const [editingName, setEditingName] = useState("")
  const [availableVoices, setAvailableVoices] = useState([])
  const [showVoiceOptions, setShowVoiceOptions] = useState(false)
  const [selectedVoice, setSelectedVoice] = useState(
    () => localStorage.getItem("sanctuary_tts_voice") || "af_sarah",
  )
  const [privacySeen, setPrivacySeen] = useState(
    () => localStorage.getItem("sanctuary_privacy_seen") === "true",
  )

  const user = useMemo(() => getUser(), [])
  const recentMoods = useMemo(() => {
    const all = getMoodRatings()
    return all.slice(-7)
  }, [])

  useEffect(() => {
    setSessions(getAllSessions())
  }, [])

  useEffect(() => {
    let isMounted = true
    const fetchVoices = async () => {
      try {
        const response = await fetch(`${CONFIG.KOKORO_URL}/v1/voices`)
        if (!response.ok) throw new Error("voices fetch failed")
        const payload = await response.json()
        const rawList = Array.isArray(payload)
          ? payload
          : payload?.data || payload?.voices || []
        const names = rawList
          .map((voice) => (typeof voice === "string" ? voice : voice?.name))
          .filter(Boolean)
        const english = names.filter(
          (name) => name.startsWith("af_") || name.startsWith("bf_"),
        )
        if (!isMounted) return
        setAvailableVoices(english)
        setShowVoiceOptions(english.length > 0)
      } catch {
        if (!isMounted) return
        setShowVoiceOptions(false)
      }
    }
    fetchVoices()
    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (userProfile) {
      setProfileName(userProfile.name || "")
      setProfileAbout(userProfile.about || "")
    }
  }, [userProfile])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!name.trim() || !about.trim()) {
      setError("Please fill in both fields.")
      return
    }
    saveUser(name.trim(), about.trim())
    navigate("/chat")
  }

  const moodSource = DEMO_MODE ? demoMoodEntries : recentMoods
  const moodSlots = Array.from({ length: 7 }, (_, index) => {
    const entry = moodSource[index]
    return entry ? moodColors[entry.score] : null
  })

  const handleDeleteSession = (id) => {
    deleteSession(id)
    setSessions(getAllSessions())
  }

  const handleStartEditing = (session) => {
    setEditingSessionId(session.id)
    setEditingName(session.name || "")
  }

  const commitSessionName = (session) => {
    const nextName = editingName.trim() || null
    updateSessionName(session.id, nextName)
    setSessions(getAllSessions())
    setEditingSessionId(null)
  }

  const handleSaveProfile = () => {
    saveUser(profileName.trim(), profileAbout.trim())
    const nextUser = getUser()
    setUserProfile(nextUser)
    setIsProfileOpen(false)
  }

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearAll()
    window.location.reload()
  }

  const displayUser = userProfile
  const displaySessions = DEMO_MODE ? demoSessions : sessions
  const showReturning = DEMO_MODE || !firstTime
  const userInitial = displayUser?.name?.trim()?.[0]?.toUpperCase() || ""
  const voiceChoices = voiceOptions.filter((option) =>
    availableVoices.includes(option.id),
  )

  const handlePrivacyConfirm = () => {
    localStorage.setItem("sanctuary_privacy_seen", "true")
    setPrivacySeen(true)
  }

  const formatSessionDate = (value) => {
    const formatted = new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
    return formatted.replace(",", " ·")
  }

  const gradientButtonStyle = {
    background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
    boxShadow: "0 8px 24px rgba(201,184,232,0.4)",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen px-8 py-8"
    >
      <div className="relative mx-auto flex min-h-screen max-w-[480px] items-center justify-center">
        {showReturning && userInitial ? (
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false)
              setIsProfileOpen(true)
            }}
            className="absolute right-0 top-0 flex h-[42px] w-[42px] items-center justify-center rounded-full text-[1rem] font-semibold text-white"
            style={{ background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)" }}
            aria-label="Open profile"
          >
            {userInitial}
          </button>
        ) : null}

        {!showReturning ? (
          <form
            onSubmit={handleSubmit}
            className="w-full rounded-[28px] px-8 py-10"
            style={{
              background: "rgba(255,255,255,0.7)",
              backdropFilter: "blur(20px)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.08)",
            }}
          >
            <div className="text-center">
              <h1 className="text-[1.6rem] font-semibold text-[#2D2D2D]">
                Welcome. This is your safe space.
              </h1>
              <p className="mt-3 text-[0.9rem] text-[#9B8EA8]">
                Before we begin, I&apos;d love to know a little about you.
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="name"
                  className="text-[0.95rem] text-[#2D2D2D]"
                >
                  What&apos;s your name?
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 w-full rounded-[16px] border border-[#E8E0F5] bg-white/60 px-[18px] py-[14px] text-[0.95rem] outline-none focus:border-[#C9B8E8]"
                  style={{ borderWidth: "1.5px" }}
                />
              </div>

              <div>
                <label
                  htmlFor="about"
                  className="text-[0.95rem] text-[#2D2D2D]"
                >
                  Share one thing about how you&apos;ve been feeling lately
                </label>
                <textarea
                  id="about"
                  rows={4}
                  value={about}
                  onChange={(event) => setAbout(event.target.value)}
                  className="mt-2 w-full rounded-[16px] border border-[#E8E0F5] bg-white/60 px-[18px] py-[14px] text-[0.95rem] outline-none focus:border-[#C9B8E8]"
                  style={{ borderWidth: "1.5px" }}
                />
              </div>
            </div>

            {error ? (
              <p className="mt-4 text-xs text-[#E8A0A0]">{error}</p>
            ) : null}

            <button
              type="submit"
              className="mt-8 w-full rounded-[20px] py-[18px] text-[1.1rem] font-semibold text-white transition-transform hover:-translate-y-0.5"
              style={gradientButtonStyle}
            >
              Let&apos;s Begin
            </button>
          </form>
        ) : (
          <div className="flex w-full flex-col items-center justify-center text-center">
            <h1 className="text-[2rem] font-semibold text-[#2D2D2D]">
              Hello, {displayUser?.name} 🤍
            </h1>
            <p className="mt-2 text-[0.95rem] text-[#9B8EA8]">
              How are you feeling today?
            </p>

            <div className="mt-10 flex justify-center gap-[10px]">
              {moodSlots.map((color, index) => (
                <span
                  key={`mood-${index}`}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "999px",
                    transition: "all 0.3s",
                    background: color || "rgba(255,255,255,0.9)",
                    border: color ? "none" : "1px solid #E8E0F5",
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate("/chat")}
              className="mt-12 w-full rounded-[20px] py-[18px] text-[1.1rem] font-semibold text-white transition-transform hover:-translate-y-0.5"
              style={gradientButtonStyle}
            >
              Begin Session
            </button>

            {displaySessions.length ? (
              <div className="mt-10 w-full text-left">
                <p className="text-[0.75rem] text-[#9B8EA8]">
                  Recent Sessions
                </p>
                <div className="mt-3 space-y-3">
                  {displaySessions.slice(0, 3).map((session) => (
                    <div
                      key={session.id}
                      className="rounded-2xl bg-white/70 px-[18px] py-[14px]"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          {editingSessionId === session.id ? (
                            <input
                              value={editingName}
                              onChange={(event) =>
                                setEditingName(event.target.value)
                              }
                              onBlur={() => commitSessionName(session)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault()
                                  commitSessionName(session)
                                }
                              }}
                              className="w-full rounded-[12px] border border-[#E8E0F5] bg-white/80 px-2 py-1 text-[0.85rem] text-[#2D2D2D] outline-none"
                              style={{ borderWidth: "1.5px" }}
                              autoFocus
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartEditing(session)}
                              className="text-left text-[0.9rem] font-semibold text-[#2D2D2D]"
                            >
                              {session.name
                                ? session.name
                                : `Session · ${formatSessionDate(session.date)}`}
                            </button>
                          )}
                          <p className="mt-1 text-[0.75rem] text-[#9B8EA8]">
                            {(session.dateLabel ||
                              formatSessionDate(session.date)) +
                              " · " +
                              `${session.messageCount} messages`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(session.id)}
                          className="text-sm text-[#9B8EA8]"
                          aria-label="Delete session"
                        >
                          ×
                        </button>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/chat?sessionId=${session.id}`)
                          }
                          className="rounded-full px-3 py-1 text-xs text-[#2D2D2D]"
                          style={{ background: "rgba(201,184,232,0.4)" }}
                        >
                          Resume
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="mt-12 px-4 text-center text-[0.72rem] text-[#C4B8D0]">
              Sanctuary is a supportive companion, not a replacement for
              professional mental health care.
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isProfileOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-20 bg-black/40"
              onClick={() => setIsProfileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed right-0 top-0 z-30 h-full w-[320px] px-6 py-6"
              style={{
                background: "rgba(255,255,255,0.9)",
                backdropFilter: "blur(20px)",
              }}
            >
              <div className="flex items-start justify-between">
                <h2 className="text-[1.2rem] font-semibold text-[#2D2D2D]">
                  Your Profile
                </h2>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="text-xl text-[#9B8EA8]"
                >
                  ×
                </button>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="text-[0.85rem] text-[#2D2D2D]"
                  >
                    Your name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                    className="mt-2 w-full rounded-[16px] border border-[#E8E0F5] bg-white/70 px-4 py-3 text-[0.9rem] outline-none focus:border-[#C9B8E8]"
                    style={{ borderWidth: "1.5px" }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-about"
                    className="text-[0.85rem] text-[#2D2D2D]"
                  >
                    About you
                  </label>
                  <textarea
                    id="profile-about"
                    rows={4}
                    value={profileAbout}
                    onChange={(event) => setProfileAbout(event.target.value)}
                    className="mt-2 w-full rounded-[16px] border border-[#E8E0F5] bg-white/70 px-4 py-3 text-[0.9rem] outline-none focus:border-[#C9B8E8]"
                    style={{ borderWidth: "1.5px", resize: "none" }}
                  />
                </div>

                {showVoiceOptions && voiceChoices.length ? (
                  <div>
                    <p className="text-[0.85rem] text-[#2D2D2D]">
                      Assistant Voice
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {voiceChoices.map((option) => {
                        const isSelected = selectedVoice === option.id
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              setSelectedVoice(option.id)
                              localStorage.setItem(
                                "sanctuary_tts_voice",
                                option.id,
                              )
                            }}
                            className="rounded-full px-3 py-1 text-xs font-semibold"
                            style={
                              isSelected
                                ? {
                                    background:
                                      "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
                                    color: "#ffffff",
                                  }
                                : {
                                    background: "#ffffff",
                                    border: "1.5px solid #E8E0F5",
                                    color: "#2D2D2D",
                                  }
                            }
                          >
                            {option.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleSaveProfile}
                className="mt-6 w-full rounded-[20px] py-[14px] text-[0.95rem] font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
                  boxShadow: "0 8px 24px rgba(201,184,232,0.4)",
                }}
              >
                Save Changes
              </button>

              <div className="mt-6 h-px w-full bg-[#E8E0F5]" />

              <button
                type="button"
                onClick={handleClearAll}
                className="mt-6 text-left text-[0.8rem] text-[#C97C7C]"
              >
                {confirmClear
                  ? "Are you sure? This cannot be undone"
                  : "Clear all data"}
              </button>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {!privacySeen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.25 }}
              className="fixed left-1/2 top-1/2 z-50 w-[90%] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white/90 px-6 py-6 text-center shadow-xl"
              style={{ backdropFilter: "blur(16px)" }}
            >
              <h2 className="text-[1.2rem] font-semibold text-[#2D2D2D]">
                Your privacy, fully protected
              </h2>
              <p className="mt-3 text-[0.85rem] text-[#9B8EA8]">
                Sanctuary runs entirely on your device. Your conversations never
                leave your computer. No accounts, no cloud, no tracking.
              </p>
              <button
                type="button"
                onClick={handlePrivacyConfirm}
                className="mt-6 w-full rounded-[18px] py-3 text-sm font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
                  boxShadow: "0 8px 24px rgba(201,184,232,0.35)",
                }}
              >
                Got it, let&apos;s begin
              </button>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}
