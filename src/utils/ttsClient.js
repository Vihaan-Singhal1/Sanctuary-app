import { CONFIG } from "../config.js"

async function speak(text, onStart, onEnd, onError) {
  try {
    onStart?.()

    const savedVoice = localStorage.getItem("sanctuary_tts_voice") || "af_sarah"
    const response = await fetch(`${CONFIG.KOKORO_URL}/v1/audio/speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "kokoro",
        input: text,
        voice: savedVoice,
        response_format: "mp3",
        speed: 0.95,
      }),
    })

    if (!response.ok) throw new Error("Kokoro TTS failed")

    const audioBlob = await response.blob()
    const audioUrl = URL.createObjectURL(audioBlob)
    const audio = new Audio(audioUrl)

    audio.onended = () => {
      URL.revokeObjectURL(audioUrl)
      onEnd?.()
    }

    audio.onerror = () => {
      URL.revokeObjectURL(audioUrl)
      onError?.("Audio playback failed")
    }

    await audio.play()
    return audio
  } catch (err) {
    console.warn("Kokoro TTS error, falling back to browser voice:", err)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.88
    utterance.pitch = 1.05
    const voices = window.speechSynthesis.getVoices()
    const fallback = voices.find((v) => v.name.includes("Samantha")) || voices[0]
    if (fallback) utterance.voice = fallback
    window.speechSynthesis.speak(utterance)
    onEnd?.()
  }
}

function stopSpeaking(audioRef) {
  if (audioRef?.current) {
    audioRef.current.pause()
    audioRef.current.currentTime = 0
  }
  window.speechSynthesis.cancel()
}

export { speak, stopSpeaking }
