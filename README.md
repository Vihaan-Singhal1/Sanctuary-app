<p align="center">
  <img src="public/screenshots/banner.svg" alt="Sanctuary" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/runs-100%25%20locally-6B9E78?style=for-the-badge" alt="Local" />
  <img src="https://img.shields.io/badge/data%20collection-none-C9B8E8?style=for-the-badge" alt="Private" />
  <img src="https://img.shields.io/badge/built%20with-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/AI-Ollama-black?style=for-the-badge" alt="Ollama" />
</p>

<br/>

<p align="center">
  <em>Talk through your thoughts with a warm AI. Your conversations never leave your device.</em>
</p>

---

## Screenshots

<p align="center">
  <img src="public/screenshots/home-page.png" alt="Home Screen" width="32%" />
  <img src="public/screenshots/chat.png" alt="Chat Interface" width="32%" />
  <img src="public/screenshots/feedback.png" alt="Mood Check-in" width="32%" />
</p>

---

## What is Sanctuary?

Sanctuary is a locally-run AI therapy companion built for reflection and emotional support. It uses open-source language models running entirely on your machine — no API keys, no subscriptions, no data ever sent anywhere.

You can talk or type freely. The AI remembers context within and across sessions. After each session you rate how you feel, slowly building a private mood picture over time.

> ⚠️ Sanctuary is a supportive tool, not a replacement for professional mental health care. If you are in crisis please reach out to a mental health professional or crisis line in your area.

---

## Features

| | |
|---|---|
| 💬 **Voice & text** | Speak naturally or type — your choice every session |
| 🧠 **Memory** | Remembers your name, context, and past sessions |
| 🎙️ **Natural voice** | Powered by Kokoro TTS running fully locally |
| 📊 **Mood tracking** | Rate how you feel, watch the pattern over time |
| 🗂️ **Chat history** | Every session saved, named, and resumable |
| ✏️ **Auto-named sessions** | AI generates a title for each conversation |
| 🔒 **100% private** | Zero telemetry, zero external calls, ever |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS + Framer Motion |
| AI Model | Ollama (phi3:mini / mistral) |
| Voice Output | Kokoro TTS (local Docker) |
| Voice Input | Web Speech API (Chrome) |
| Sentiment | sentiment.js |
| Storage | Browser localStorage |
| Backend | None — fully client-side |

---

## Getting Started

### Prerequisites

Two local services need to be running:

**1. Ollama** — [install from ollama.com](https://ollama.com), then:
```bash
ollama pull phi3:mini
```

**2. Kokoro TTS** — for natural voice output (requires Docker):
```bash
docker run -p 8880:8880 ghcr.io/remsky/kokoro-fastapi-cpu:v0.2.2
```
> Skip this if you don't need voice — the app falls back to browser TTS automatically.

---

### Run the app
```bash
git clone https://github.com/YOUR_USERNAME/sanctuary-app.git
cd sanctuary-app
npm install
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173)

---

### Build for production
```bash
npm run build
npm run preview
```

---

## Privacy

Everything runs on your machine. Here's what that means concretely:

- ✅ AI inference → your machine via Ollama
- ✅ Voice synthesis → your machine via Kokoro
- ✅ All data → your browser's localStorage only
- ✅ No accounts, no auth, no tracking
- ✅ No calls to any external server, ever
- ✅ Wipe everything anytime from the Profile section

---

## Project Structure
```
src/
  components/       Reusable UI components
  pages/
    Home.jsx        Dashboard, mood history, session list
    Chat.jsx        Main conversation interface
    PostSession.jsx Mood rating after each session
  utils/
    ollamaClient.js Ollama API + system prompt builder
    ttsClient.js    Kokoro TTS with browser fallback
  store/
    memoryStore.js  All localStorage read/write logic
```

---

## Roadmap

- [ ] Exportable session journal as PDF
- [ ] Guided breathing exercises triggered by sentiment
- [ ] Multiple AI personas and voices
- [ ] Daily check-in reminders via browser notifications
- [ ] PWA support for mobile

---

## License

MIT — use it, fork it, build on it.

---

<p align="center">
  <em>Built with care. Your mental health matters. 🌿</em>
</p>
