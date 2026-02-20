const USER_KEY = "sanctuary_user"
const SUMMARIES_KEY = "sanctuary_summaries"
const MOODS_KEY = "sanctuary_moods"
const SESSIONS_KEY = "sanctuary_sessions"

export function isFirstTime() {
  return localStorage.getItem(USER_KEY) === null
}

export function saveUser(name, about) {
  const payload = { name, about }
  localStorage.setItem(USER_KEY, JSON.stringify(payload))
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function saveSessionSummary(summaryText) {
  const raw = localStorage.getItem(SUMMARIES_KEY)
  const summaries = raw ? JSON.parse(raw) : []
  const next = [summaryText, ...summaries].slice(0, 3)
  localStorage.setItem(SUMMARIES_KEY, JSON.stringify(next))
}

export function getSummaries() {
  const raw = localStorage.getItem(SUMMARIES_KEY)
  return raw ? JSON.parse(raw) : []
}

export function saveMoodRating(score) {
  const raw = localStorage.getItem(MOODS_KEY)
  const moods = raw ? JSON.parse(raw) : []
  const next = [...moods, { date: new Date().toISOString(), score }].slice(-30)
  localStorage.setItem(MOODS_KEY, JSON.stringify(next))
}

export function getMoodRatings() {
  const raw = localStorage.getItem(MOODS_KEY)
  return raw ? JSON.parse(raw) : []
}

export function saveFullSession(messages, name = null) {
  const raw = localStorage.getItem(SESSIONS_KEY)
  const sessions = raw ? JSON.parse(raw) : []
  const sessionId = Date.now()
  const session = {
    id: sessionId,
    date: new Date().toISOString(),
    name,
    messages,
    messageCount: messages.length,
  }
  const next = [session, ...sessions].slice(0, 10)
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(next))
  return sessionId
}

export function getAllSessions() {
  const raw = localStorage.getItem(SESSIONS_KEY)
  return raw ? JSON.parse(raw) : []
}

export function deleteSession(id) {
  const raw = localStorage.getItem(SESSIONS_KEY)
  const sessions = raw ? JSON.parse(raw) : []
  const next = sessions.filter((session) => session.id !== id)
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(next))
}

export function updateSessionName(id, name) {
  const raw = localStorage.getItem(SESSIONS_KEY)
  const sessions = raw ? JSON.parse(raw) : []
  const next = sessions.map((session) =>
    session.id === id ? { ...session, name } : session,
  )
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(next))
}

export function clearAll() {
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem(SUMMARIES_KEY)
  localStorage.removeItem(MOODS_KEY)
  localStorage.removeItem(SESSIONS_KEY)
}
