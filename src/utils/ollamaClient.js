import { CONFIG } from "../config.js"
import { getSummaries, getUser } from "../store/memoryStore.js"

export async function streamChat(messages, onChunk, onDone, onError) {
  try {
    const response = await fetch(`${CONFIG.OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: CONFIG.DEFAULT_MODEL,
        messages,
        stream: true,
      }),
    })

    if (!response.ok || !response.body) {
      throw new Error("Ollama connection failed")
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    let accumulated = ""

    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() || ""

      for (const line of lines) {
        if (!line.trim()) continue
        const chunk = JSON.parse(line)
        const text = chunk?.message?.content || ""
        if (text) {
          accumulated += text
          onChunk(text)
        }
        if (chunk?.done === true) {
          onDone()
          return
        }
      }
    }
  } catch {
    onError(
      "I'm having trouble connecting. Make sure Ollama is running on your machine.",
    )
  }
}

export function buildSystemPrompt() {
  const user = getUser()
  const summaries = getSummaries()

  const name = user?.name || ""
  const about = user?.about || ""

  const base =
    "You are a warm, gentle, and supportive therapy companion named Sage. " +
    `The user's name is ${name}. A little about them: ${about}. `

  const history = summaries.length
    ? `In previous sessions they shared: ${summaries
        .map((summary) => `${summary}.`)
        .join(" ")} `
    : ""

  return (
    base +
    history +
    "Always be empathetic and conversational. Ask one gentle open question at a time. " +
    "Keep responses to 2-3 sentences unless the person clearly needs more. " +
    "Never diagnose. Never give medical advice. You are a compassionate listener."
  )
}
