export const CONFIG = {
  OLLAMA_URL: import.meta.env.VITE_OLLAMA_URL || "http://localhost:11434",
  KOKORO_URL: import.meta.env.VITE_KOKORO_URL || "http://localhost:8880",
  DEFAULT_MODEL: import.meta.env.VITE_MODEL || "phi3:mini",
  APP_VERSION: "1.0.0",
}
