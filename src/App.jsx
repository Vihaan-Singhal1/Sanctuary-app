import { AnimatePresence, motion } from "framer-motion"
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom"
import Home from "./pages/Home.jsx"
import Chat from "./pages/Chat.jsx"
import PostSession from "./pages/PostSession.jsx"
import SetupChecker from "./components/SetupChecker.jsx"

export default function App() {
  return (
    <BrowserRouter>
      <SetupChecker />
      <AppRoutes />
    </BrowserRouter>
  )
}

function PageWrapper({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  )
}

function AppRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageWrapper>
              <Home />
            </PageWrapper>
          }
        />
        <Route
          path="/chat"
          element={
            <PageWrapper>
              <Chat />
            </PageWrapper>
          }
        />
        <Route
          path="/post-session"
          element={
            <PageWrapper>
              <PostSession />
            </PageWrapper>
          }
        />
      </Routes>
    </AnimatePresence>
  )
}
