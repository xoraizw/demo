# ManStrong2 - Chatbot & CRM System

A comprehensive chatbot and CRM system for ManStrong2, helping men 40-70 transform their health through consultations with Dr. Suren Naidoo.

## Features

- 🤖 **AI-Powered Chatbot** - Answer questions about ManStrong2 programs, diabetes reversal, heart health, and more
- 📅 **Appointment Booking** - Schedule consultations with Dr. Suren Naidoo directly through the chatbot
- 📊 **CRM Dashboard** - Real-time analytics and lead management
- 📈 **Analytics Tracking** - Track page visits, conversations, leads, and appointments
- 💬 **Conversation History** - View all chatbot interactions
- 👥 **Lead Management** - Capture and manage leads from website visitors

## Tech Stack

- **Frontend**: React + Vite
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI GPT-3.5 Turbo
- **Charts**: Recharts
- **Icons**: Lucide React

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env` file with:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_key
   VITE_OPENAI_API_KEY=your_openai_key
   ```

3. **Set up Supabase database:**
   - Run the SQL schema from `supabase-manstrong2-schema.sql` in your Supabase SQL Editor

4. **Start development server:**
   ```bash
   npm run dev
   ```

For detailed setup instructions, see [SETUP-INSTRUCTIONS.md](./SETUP-INSTRUCTIONS.md)

## Project Structure

```
ManStrong2/
├── public/
│   └── ManStrong2 - Transform Your Health After 40.html  # Website HTML
├── src/
│   ├── components/
│   │   ├── Chatbot.jsx              # Main chatbot component
│   │   └── AppointmentCalendar.jsx   # Calendar for booking
│   ├── pages/
│   │   ├── WebsitePage.jsx           # Main website page
│   │   └── CRMPage.jsx               # CRM dashboard
│   ├── services/
│   │   └── chatbotService.js        # OpenAI integration
│   ├── lib/
│   │   └── supabase.js               # Supabase client & tracking
│   ├── App.jsx                        # Main app component
│   └── main.jsx                      # Entry point
├── supabase-manstrong2-schema.sql     # Database schema
└── SETUP-INSTRUCTIONS.md              # Detailed setup guide
```

## Key Features

### Chatbot
- Natural language understanding
- Context-aware responses about ManStrong2
- Appointment booking flow
- Lead capture forms
- Real-time conversation tracking

### CRM Dashboard
- Visitor analytics
- Conversation metrics
- Lead management
- Appointment tracking
- Section view analytics
- Topic analysis

## Environment Variables

Required environment variables:

- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key
- `VITE_OPENAI_API_KEY` - Your OpenAI API key

## Database Schema

The system uses the following Supabase tables:

- `page_visits` - Track website page visits
- `section_views` - Track which sections users view
- `chatbot_interactions` - Track chatbot opens/clicks
- `conversations` - Store all chatbot conversations
- `leads` - Store captured lead information
- `appointments` - Store booked appointments with Dr. Naidoo

## Development

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## License

Private project for ManStrong2
