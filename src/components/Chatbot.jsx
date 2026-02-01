import { useState, useEffect, useRef } from 'react'
import { MessageCircle, X, Send, Loader2, Calendar as CalendarIcon, HelpCircle, Phone } from 'lucide-react'
import { ChatbotService } from '../services/chatbotService'
import { trackChatbotOpen, trackConversation, trackLead, trackAppointment, getSessionId } from '../lib/supabase'
import AppointmentCalendar from './AppointmentCalendar'

const chatbotService = new ChatbotService()

const CHAT_OPTIONS = [
  { id: 'general', label: 'General Inquiry', icon: HelpCircle, description: 'Ask about NLP, EI, or programs' },
  { id: 'appointment', label: 'Book Training', icon: CalendarIcon, description: 'Sign up for a program/training' },
  { id: 'contact', label: 'Contact Us', icon: Phone, description: 'Get our contact details' }
]

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId] = useState(getSessionId())
  const [currentWorkflow, setCurrentWorkflow] = useState(null) // 'general', 'appointment', 'contact', 'lead-form'
  const [showOptions, setShowOptions] = useState(true)
  const [showLeadForm, setShowLeadForm] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', interest: '' })
  const [selectedSlot, setSelectedSlot] = useState(null)
  const messagesEndRef = useRef(null)
  const hasTrackedOpen = useRef(false)

  useEffect(() => {
    if (isOpen && !hasTrackedOpen.current) {
      trackChatbotOpen(sessionId)
      hasTrackedOpen.current = true

      // Welcome message with options
      setMessages([{
        id: Date.now(),
        text: "Welcome to Conscious Solutions! 👋 I'm here to help you explore our training programs and answer questions. How can I assist you today?",
        sender: 'bot',
        showOptions: true
      }])
    }
  }, [isOpen, sessionId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleOptionSelect = (optionId) => {
    setCurrentWorkflow(optionId)
    setShowOptions(false)

    const userMsg = {
      id: Date.now(),
      text: CHAT_OPTIONS.find(o => o.id === optionId)?.label,
      sender: 'user'
    }
    setMessages(prev => [...prev, userMsg])

    // Handle different workflows
    setTimeout(() => {
      if (optionId === 'general') {
        const botMsg = {
          id: Date.now() + 1,
          text: "I'm here to answer questions about our trainings: Leadership, Presentation Excellence, Emotional Intelligence, Accountability & Efficiency Booster, Business Communication, and Customer Service. What would you like to know?",
          sender: 'bot'
        }
        setMessages(prev => [...prev, botMsg])
      } else if (optionId === 'appointment') {
        const botMsg = {
          id: Date.now() + 1,
          text: "Excellent choice! I'll help you start the enrollment process for our trainings. First, please share your contact details and which program you're interested in:",
          sender: 'bot'
        }
        setMessages(prev => [...prev, botMsg])
        setShowLeadForm(true)
        setFormData({ ...formData, interest: '' })
      } else if (optionId === 'contact') {
        const botMsg = {
          id: Date.now() + 1,
          text: "📍 **Conscious Solutions**\n\n📞 **Phones:** +91-90493-19471, +91-97692-77975\n📧 **Email:** info@conscioussolutions.com\n\nWould you like to book a training or ask anything else?",
          sender: 'bot',
          showOptions: true
        }
        setMessages(prev => [...prev, botMsg])
        setShowOptions(true)
      }
    }, 500)
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return

    const userMsg = inputMessage.trim()
    const userMessageObj = {
      id: Date.now(),
      text: userMsg,
      sender: 'user'
    }

    setMessages(prev => [...prev, userMessageObj])
    setInputMessage('')
    setIsLoading(true)

    try {
      const response = await chatbotService.chat(userMsg, null)

      const botMessageObj = {
        id: Date.now() + 1,
        text: response.message,
        sender: 'bot',
        showOptions: response.intent === 'contact_info' || response.intent === 'booking'
      }

      setMessages(prev => [...prev, botMessageObj])

      // Track conversation
      await trackConversation(sessionId, userMsg, response.message, response.topic)

      // Check if we should show lead capture or switch workflow
      if (response.intent === 'booking') {
        setCurrentWorkflow('appointment')
        setFormData(prev => ({ ...prev, interest: '' }))
        setTimeout(() => {
          setShowLeadForm(true)
          setShowOptions(false)
        }, 1000)
      } else if (response.intent === 'contact_info') {
        setCurrentWorkflow('contact')
        setTimeout(() => {
          setShowOptions(true)
        }, 500)
      }

    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        text: "I apologize, I'm having trouble right now. Please try again.",
        sender: 'bot'
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleLeadSubmit = async (e) => {
    e.preventDefault()

    try {
      await trackLead(sessionId, formData.name, formData.email, formData.phone, formData.interest)

      if (currentWorkflow === 'appointment') {
        // For Conscious Solutions, we'll suggest a preferred time for a callback/consultation
        setMessages(prev => [...prev, {
          id: Date.now(),
          text: `Thank you, ${formData.name}! Now please select a preferred time for us to discuss the ${formData.interest} with you:`,
          sender: 'bot'
        }])
        setShowLeadForm(false)
        setShowCalendar(true)
      } else {
        // Just lead capture
        setMessages(prev => [...prev, {
          id: Date.now(),
          text: `Thank you, ${formData.name}! We've received your information and our team will contact you at ${formData.email} shortly. Is there anything else I can help you with?`,
          sender: 'bot',
          showOptions: true
        }])
        setShowLeadForm(false)
        setShowOptions(true)
        setFormData({ name: '', email: '', phone: '', interest: '' })
      }
    } catch (error) {
      console.error('Error submitting lead:', error)
    }
  }

  const handleAppointmentConfirm = async () => {
    if (!selectedSlot) return

    try {
      // Track appointment with selected time slot
      await trackAppointment(sessionId, null, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        type: 'Training Consultation',
        interest: formData.interest,
        date: selectedSlot.date,
        time: selectedSlot.time
      })

      setMessages(prev => [...prev, {
        id: Date.now(),
        text: `Perfect! We've scheduled a session to discuss your interest in ${formData.interest} on ${selectedSlot.date} at ${selectedSlot.time}. You'll receive a confirmation email at ${formData.email}. We look forward to connecting with you!`,
        sender: 'bot',
        showOptions: true
      }])

      setShowCalendar(false)
      setShowOptions(true)
      setSelectedSlot(null)
      setFormData({ name: '', email: '', phone: '', interest: '' })
      setCurrentWorkflow(null)
    } catch (error) {
      console.error('Error confirming appointment:', error)
    }
  }

  const resetChat = () => {
    setCurrentWorkflow(null)
    setShowOptions(true)
    setShowLeadForm(false)
    setShowCalendar(false)
    setMessages([{
      id: Date.now(),
      text: "How else can I help you with our trainings?",
      sender: 'bot',
      showOptions: true
    }])
  }

  return (
    <>
      {/* Chatbot Toggle Button + Popout */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 flex items-end gap-0 z-50">
          {/* Popout bubble - stands out, encourages click */}
          <div className="mb-1 mr-2 px-4 py-3 bg-white rounded-2xl rounded-br-md shadow-xl border-2 border-emerald-200 max-w-[240px] animate-in fade-in slide-in-from-right-4 duration-500">
            <p className="text-sm font-bold text-gray-900 leading-snug">Questions about our trainings?</p>
            <p className="text-xs text-gray-600 mt-0.5">Chat with us — we&apos;re here to help.</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-2 flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              Tap to open
            </p>
          </div>
          <button
            onClick={() => setIsOpen(true)}
            className="relative bg-emerald-600 hover:bg-emerald-500 text-white rounded-full p-4 shadow-2xl hover:scale-110 active:scale-105 transition-all duration-200 border-2 border-emerald-400 ring-4 ring-emerald-400/20"
            aria-label="Open chatbot"
          >
            <MessageCircle size={28} />
            <span className="absolute -top-1 -right-1 bg-white text-emerald-600 text-xs rounded-full w-6 h-6 flex items-center justify-center animate-bounce shadow-lg font-bold border-2 border-emerald-600">
              !
            </span>
          </button>
        </div>
      )}

      {/* Chatbot Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-[400px] h-[650px] bg-white rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] flex flex-col z-50 border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="bg-white p-6 flex items-center justify-between border-b border-gray-50">
            <div className="flex items-center gap-4">
              <div className="bg-emerald-50 p-2.5 rounded-2xl shadow-sm">
                <MessageCircle size={24} className="text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg leading-tight">Conscious Solutions</h3>
                <p className="text-xs text-emerald-600 flex items-center gap-1.5 font-semibold mt-0.5">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  Chat
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:bg-gray-100 rounded-full p-2 transition-all duration-200 text-gray-400 hover:text-gray-600"
              aria-label="Close chatbot"
            >
              <X size={24} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#fcfdfe]">
            {messages.map((message) => (
              <div key={message.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-[1.25rem] px-5 py-3.5 ${message.sender === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-none shadow-md'
                      : 'bg-white text-gray-800 shadow-sm rounded-bl-none border border-gray-100'
                      }`}
                  >
                    <p className="text-[0.925rem] leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>
                  </div>
                </div>

                {/* Show options after message */}
                {message.showOptions && showOptions && (
                  <div className="mt-5 space-y-2.5 ml-2">
                    {CHAT_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => handleOptionSelect(option.id)}
                        className="w-full bg-white hover:bg-emerald-50/50 border border-gray-100 hover:border-emerald-200 rounded-2xl p-4 text-left transition-all duration-300 hover:shadow-md group active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-4">
                          <div className="bg-emerald-50 p-2.5 rounded-xl group-hover:bg-emerald-100 transition-colors">
                            <option.icon size={20} className="text-emerald-600" />
                          </div>
                          <div className="flex-1">
                            <p className="font-bold text-gray-900 text-sm group-hover:text-emerald-700 transition-colors">{option.label}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{option.description}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start animate-pulse">
                <div className="bg-white text-gray-800 rounded-2xl rounded-bl-none px-5 py-3.5 shadow-sm border border-gray-100">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                </div>
              </div>
            )}

            {/* Lead Form */}
            {showLeadForm && (
              <div className="bg-white p-6 rounded-3xl shadow-xl border border-gray-100 animate-in zoom-in-95 duration-300">
                <h4 className="font-bold mb-4 text-gray-900 text-center">Enrollment Interest</h4>
                <form onSubmit={handleLeadSubmit} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 ml-1">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 ml-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="e.g. john@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 ml-1">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="e.g. +91 90000 00000"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 ml-1">Training Interested In</label>
                    <select
                      value={formData.interest}
                      onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none bg-white"
                      required
                    >
                      <option value="">-Select-</option>
                      <option value="Leadership Training">Leadership Training</option>
                      <option value="Presentation Excellence">Presentation Excellence</option>
                      <option value="Emotional Intelligence">Emotional Intelligence</option>
                      <option value="Accountability & Efficiency Booster">Accountability & Efficiency Booster</option>
                      <option value="Business Communication">Business Communication</option>
                      <option value="Customer Service">Customer Service</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-emerald-600 text-white py-4 rounded-2xl hover:bg-emerald-700 transition-all duration-300 text-sm font-bold shadow-lg shadow-emerald-200 active:scale-[0.98] mt-2"
                  >
                    Continue to Schedule
                  </button>
                </form>
              </div>
            )}

            {/* Calendar */}
            {showCalendar && (
              <div className="bg-white p-5 rounded-3xl shadow-xl border border-gray-100 animate-in zoom-in-95 duration-300">
                <AppointmentCalendar
                  onSelectSlot={setSelectedSlot}
                  selectedSlot={selectedSlot}
                />
                <button
                  onClick={handleAppointmentConfirm}
                  disabled={!selectedSlot}
                  className="w-full mt-5 bg-emerald-600 text-white py-4 rounded-2xl hover:bg-emerald-700 transition-all duration-300 text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-200 active:scale-[0.98]"
                >
                  Confirm Preferred Time
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          {(currentWorkflow === 'general' || (!showLeadForm && !showCalendar && messages.length > 0)) && (
            <div className="p-6 border-t border-gray-50 bg-white">
              <div className="flex gap-3 items-end">
                <div className="flex-1 bg-gray-50 rounded-2xl px-4 py-2 border border-transparent focus-within:border-emerald-200 focus-within:bg-white transition-all">
                  <textarea
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your question..."
                    rows="1"
                    className="w-full py-2 bg-transparent focus:outline-none text-[0.925rem] resize-none overflow-hidden"
                    disabled={isLoading}
                    style={{
                      minHeight: '24px',
                      maxHeight: '120px'
                    }}
                    onInput={(e) => {
                      e.target.style.height = 'auto'
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                    }}
                  />
                </div>
                <button
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-emerald-600 text-white rounded-xl p-3.5 hover:bg-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-md active:scale-95"
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </div>
              <button
                onClick={resetChat}
                className="w-full mt-4 text-xs text-gray-400 hover:text-emerald-600 transition-colors font-bold uppercase tracking-wider"
              >
                ← Return to main Menu
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
