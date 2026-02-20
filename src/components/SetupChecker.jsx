import { useEffect, useState } from "react"
import { CONFIG } from "../config.js"

export default function SetupChecker() {
  const [missingOllama, setMissingOllama] = useState(false)

  useEffect(() => {
    let isMounted = true
    const check = async () => {
      try {
        const response = await fetch(`${CONFIG.OLLAMA_URL}/api/tags`)
        if (!response.ok) throw new Error("Ollama not available")
        if (isMounted) setMissingOllama(false)
      } catch {
        if (isMounted) setMissingOllama(true)
      }
    }
    check()
    return () => {
      isMounted = false
    }
  }, [])

  if (!missingOllama) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 px-6 text-center">
      <div className="w-full max-w-md rounded-[20px] bg-white/95 p-8 shadow-xl">
        <h2 className="text-[1.2rem] font-semibold text-[#2D2D2D]">
          Ollama isn&apos;t running on this machine.
        </h2>
        <p className="mt-3 text-[0.9rem] text-[#9B8EA8]">
          To use Sanctuary, you need to install and run Ollama locally.
        </p>
      </div>
    </div>
  )
}
