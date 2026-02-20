import { useState } from "react"
import { motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import { saveMoodRating } from "../store/memoryStore.js"

const moodOptions = [
  { emoji: "😔", score: 1, color: "#B0C4DE" },
  { emoji: "😐", score: 2, color: "#C3B1E1" },
  { emoji: "🙂", score: 3, color: "#F0D9B5" },
  { emoji: "😊", score: 4, color: "#B5D5C5" },
  { emoji: "🌟", score: 5, color: "#FFD6A5" },
]

const DEMO_MODE = true

export default function PostSession() {
  const navigate = useNavigate()
  const [selectedScore, setSelectedScore] = useState(DEMO_MODE ? 3 : null)

  const handleSave = () => {
    if (!selectedScore) return
    saveMoodRating(selectedScore)
    navigate("/")
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen px-8 py-10"
    >
      <div className="mx-auto flex min-h-screen max-w-[480px] items-center justify-center">
        <div className="w-full text-center">
          <h1 className="text-[1.5rem] font-semibold text-[#2D2D2D]">
            How are you leaving today?
          </h1>
          <p className="mt-2 text-[0.85rem] text-[#9B8EA8]">
            There are no right answers.
          </p>

          <div className="mt-12 flex justify-center gap-4">
            {moodOptions.map((option) => {
              const isSelected = selectedScore === option.score
              return (
                <motion.button
                  key={option.score}
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedScore(option.score)}
                  className="flex h-16 w-16 items-center justify-center rounded-full text-[1.8rem]"
                  style={{
                    background: "#FFFFFF",
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    transform: isSelected ? "scale(1.15)" : "scale(1)",
                    boxShadow: isSelected
                      ? `0 0 24px ${option.color}`
                      : "0 4px 16px rgba(0,0,0,0.08)",
                  }}
                >
                  {option.emoji}
                </motion.button>
              )
            })}
          </div>

          <textarea
            rows={4}
            placeholder="Anything you want to note about today?"
            className="mt-10 w-full rounded-[16px] border border-[#E8E0F5] bg-white/60 px-4 py-4 text-[0.9rem] outline-none"
            style={{ resize: "none", minHeight: 80, borderWidth: "1.5px" }}
          />

          <button
            type="button"
            onClick={handleSave}
            disabled={!selectedScore}
            className="mt-6 w-full rounded-[20px] px-6 py-[18px] text-[1.05rem] font-semibold text-white"
            style={{
              background: "linear-gradient(135deg, #C9B8E8, #E8A0A0)",
              opacity: selectedScore ? 1 : 0.4,
              cursor: selectedScore ? "pointer" : "not-allowed",
            }}
          >
            Save &amp; Go Home
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-4 text-xs text-[#9B8EA8]"
            style={{ textDecoration: "underline" }}
          >
            Skip
          </button>
        </div>
      </div>
    </motion.div>
  )
}
