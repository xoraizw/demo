import { useEffect } from 'react'
import Chatbot from '../components/Chatbot'
import { trackPageVisit, getSessionId } from '../lib/supabase'

export default function WebsitePage() {
  const sessionId = getSessionId()

  useEffect(() => {
    trackPageVisit(sessionId, 'home')
  }, [sessionId])

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* Conscious Solutions Website in iframe */}
      <iframe
        src="/conscious_solutions.html"
        className="w-full h-full border-0"
        title="Conscious Solutions – by Dr. Doris (NLP)"
        id="website-iframe"
      />

      {/* Chatbot Widget */}
      <Chatbot />
    </div>
  )
}
