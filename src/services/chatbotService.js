import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
})

// =============================================================================
// KNOWLEDGE BASE (saved, not sent to API – disable to reduce OpenAI tokens/cost)
// Full training details also in: src/data/trainings-knowledge-base.md
// =============================================================================
const TRAINING_SUMMARIES_SAVED = `
AVAILABLE TRAININGS (these are the only programs we offer for corporate/website inquiries):

1. Leadership Training
   Summary: Raises leaders' confidence and authority; helps them define purpose and vision and execute it. Covers transforming resistance into agreement, ownership thinking, giving instructions successfully, mastering emotions, overcoming obstacles, implementing change. Uses Time Matrix strategic planning. For supervisors, team leaders, managers, directors, executives, women entrepreneurs. Formats: keynotes, individual/team coaching, half-day to five-day programs. Hands-on with exercises; participants leave with reflective follow-up assignments.

2. Presentation Excellence
   Summary: Boosts presentation presence and impact; overcomes nervousness; improves body, voice, and non-verbal messaging. Topics: making content simple and clear, opening presentations, handling Q&A, body/movement/gesture/voice, charisma, engagement and buy-in. For executives, managers, sales, anyone speaking to groups. Video-taped presentations and individualized step-by-step feedback. Formats: keynotes, coaching, half-day to five-day programs.

3. Emotional Intelligence
   Summary: 85% of personal and professional success is linked to how we handle ourselves and engage others. Covers letting go of worry/overthinking, shifting stress into productive attitudes, overcoming anger/frustration, transforming sadness/depression, resolving conflict, emotionally engaging with empathy. Builds Self Awareness, Self Management, Social Awareness, Relationship Management. Pre- and post-assessments; hands-on, interactive. Formats: keynotes, coaching, half-day to five-day programs.

4. Accountability & Efficiency Booster
   Summary: Addresses fragmented team dynamics, wasted time, and poor meeting preparation. Empowers ownership and accountability; reduces time lost to ineffective communication and conflict. Participants report recovering significant hours per day. Formats: keynotes, individual/team coaching, half-day to five-day programs. Follow-up procedures for long-term success.

5. Business Communication
   Summary: Reduces conflict and miscommunication; everyone takes responsibility for communication. Maintains rapport across differences (culture, age, gender). Teaches passing on challenging messages while keeping relationships. Improves instructions being followed and team responsibility. Hands-on; includes leading critical conversations and confrontation. Formats: keynotes, coaching, half-day to five-day programs.

6. Customer Service
   Summary: Builds excellent service attitude and responsiveness; reduces customer complaints. Covers ethics, courtesy, friendliness under stress; addressing emotionally charged situations and complaints; creating business relationships and accountability. Employees connect with anyone in any situation; includes follow-up sessions, email drills, video conferences, yearly review. Formats: keynotes, coaching, half-day to five-day programs.
`

const CONSCIOUS_SOLUTIONS_CONTEXT_SAVED = `
You are an AI assistant for Conscious Solutions.
Key Information:
- Conscious Solutions offers corporate and professional training programs.
- Focus: Leadership, Presentation Excellence, Emotional Intelligence, Accountability & Efficiency, Business Communication, and Customer Service.
- Contact: +91-90493-19471, +91-97692-77975, info@conscioussolutions.com
- Do NOT present yourself as "Dr. Doris's assistant"; you are the Conscious Solutions chat assistant.
`
// To re-enable knowledge base: set SYSTEM_PROMPT to include TRAINING_SUMMARIES_SAVED + CONSCIOUS_SOLUTIONS_CONTEXT_SAVED
// =============================================================================

// Minimal system prompt sent to OpenAI (no knowledge base – lower token usage / cost)
const SYSTEM_PROMPT = `You are the Conscious Solutions chat assistant. Be concise (2-3 sentences max), helpful, and professional. We offer trainings: Leadership, Presentation Excellence, Emotional Intelligence, Accountability & Efficiency Booster, Business Communication, Customer Service. Contact: +91-90493-19471, +91-97692-77975, info@conscioussolutions.com. If users want to book or enroll, direct them to share their details. Do not present yourself as Dr. Doris's assistant.`

export class ChatbotService {
  constructor() {
    this.conversationHistory = []
  }

  async chat(userMessage, onToolUse) {
    try {
      // Add user message to history
      this.conversationHistory.push({
        role: 'user',
        content: userMessage
      })

      // Detect intent
      const intent = this.detectIntent(userMessage)

      // Check if we need to capture lead or book appointment
      if (intent === 'booking') {
        return {
          message: "I'd be happy to help you with booking one of our programs or trainings. To get started, I'll need a few details to process your interest:",
          intent: 'booking',
          topic: 'Booking'
        }
      }

      if (intent === 'contact_info') {
        return {
          message: "📍 **Conscious Solutions**\n\n📞 **Phones:** +91-90493-19471, +91-97692-77975\n📧 **Email:** info@conscioussolutions.com\n\nWould you like to speak with someone about our trainings or ask anything else?",
          intent: 'contact_info',
          topic: 'Contact'
        }
      }

      // Regular conversation
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...this.conversationHistory
        ],
        temperature: 0.7,
        max_tokens: 150
      })

      const botMessage = response.choices[0].message.content

      // Add bot response to history
      this.conversationHistory.push({
        role: 'assistant',
        content: botMessage
      })

      // Keep only last 10 messages to save tokens
      if (this.conversationHistory.length > 10) {
        this.conversationHistory = this.conversationHistory.slice(-10)
      }

      return {
        message: botMessage,
        intent: intent,
        topic: this.extractTopic(userMessage)
      }
    } catch (error) {
      console.error('Chatbot error:', error)
      return {
        message: "I apologize, I'm having trouble responding right now. Please try again or contact us directly at info@conscioussolutions.com.",
        intent: 'error',
        topic: 'error'
      }
    }
  }

  detectIntent(message) {
    const lowerMessage = message.toLowerCase()

    // Contact info intent
    if (lowerMessage.includes('contact') ||
      lowerMessage.includes('phone') ||
      lowerMessage.includes('email') ||
      lowerMessage.includes('address') ||
      lowerMessage.includes('location') ||
      lowerMessage.includes('call')) {
      return 'contact_info'
    }

    // Booking intent
    if (lowerMessage.includes('book') ||
      lowerMessage.includes('enroll') ||
      lowerMessage.includes('join') ||
      lowerMessage.includes('appointment') ||
      lowerMessage.includes('training') ||
      lowerMessage.includes('program') ||
      lowerMessage.includes('schedule')) {
      return 'booking'
    }

    // NLP inquiry
    if (lowerMessage.includes('nlp') || lowerMessage.includes('linguistic')) {
      return 'nlp_inquiry'
    }

    // EI inquiry
    if (lowerMessage.includes('emotional') || lowerMessage.includes('intelligence') || lowerMessage.includes(' ei ')) {
      return 'ei_inquiry'
    }

    return 'general'
  }

  extractTopic(message) {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('nlp')) return 'NLP Training'
    if (lowerMessage.includes('emotional') || lowerMessage.includes('ei')) return 'Emotional Intelligence'
    if (lowerMessage.includes('corporate') || lowerMessage.includes('trainer')) return 'Trainer Training'
    if (lowerMessage.includes('book') || lowerMessage.includes('enroll')) return 'Booking'
    if (lowerMessage.includes('contact')) return 'Contact'
    if (lowerMessage.includes('doris') || lowerMessage.includes('founder')) return 'About Conscious Solutions'

    return 'General Inquiry'
  }

  reset() {
    this.conversationHistory = []
  }
}
