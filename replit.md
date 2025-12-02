# AI Form Filler Chrome Extension

## Project Overview
An AI-powered Chrome extension that automatically fills online forms using pre-stored user data. Features smart data extraction from text and custom Q&A management.

## Architecture

### Components
1. **Chrome Extension** (Manifest V3)
   - `manifest.json`: Extension configuration
   - `popup.html/js`: User interface with 3 tabs (Auto-Fill, Smart Extract, My Data)
   - `content.js`: Form detection, auto-fill logic with smart dropdown/radio support
   - `background.js`: Service worker for message handling
   - `styles.css`: Modern, gradient-based UI styling

2. **Backend Server** (Node.js + Express)
   - `server.js`: API endpoints for data management and extraction
   - `/api/user-data`: GET/POST user profile data
   - `/api/qa-pairs`: GET/POST/DELETE Q&A pairs
   - `/extract`: LLM-powered data extraction with Q&A generation
   - Integrates with OpenAI GPT-4o-mini
   - Runs on port 3000

3. **Database** (PostgreSQL with Drizzle ORM)
   - `user_data` table: Stores user profile information
   - `qa_pairs` table: Stores custom Q&A pairs
   - Uses Neon serverless driver for database connections

### Data Flow
1. User stores personal data in extension popup → API call → PostgreSQL database
2. User clicks "Fill Form" → Fetches data from API → Content script auto-fills
3. User pastes text in Smart Extract → Backend extracts data → Saves to database and generates Q&A

## Recent Changes
- 2025-12-02: **Database Persistence** - All data now stored in PostgreSQL database instead of localStorage
  - Added user_data and qa_pairs tables
  - API endpoints for CRUD operations
  - Chrome extension calls backend API for all data operations
- 2025-12-02: **Removed AI Chat** - Simplified extension to 3 tabs (Auto-Fill, Smart Extract, My Data)
- 2025-12-02: **Custom Q&A** - Moved Q&A creation to My Data tab for easier access
- 2025-11-05: Initial project setup with Smart Extract and form auto-fill features

## Configuration

### Environment Variables
- `OPENAI_API_KEY`: Required for AI chatbot functionality
  - Get from: https://platform.openai.com/api-keys
  - Add to Replit Secrets

### Workflow
- **chatbot-server**: Runs the backend API on port 3000
  - Command: `npm start`
  - Status: Should be running for chatbot features

## Tech Stack
- Chrome Extension Manifest V3
- Vanilla JavaScript (no frameworks)
- Node.js + Express.js
- OpenAI API (GPT-4o-mini)
- Chrome Storage API
- HTML5/CSS3

## Installation for Users
1. Load extension in Chrome: `chrome://extensions/` → Enable Developer Mode → Load Unpacked
2. Add OPENAI_API_KEY to environment (for chatbot features)
3. Backend server runs automatically

## Key Features
- One-click form auto-fill
- Smart data extraction from unstructured text (resumes, bios, email signatures)
- Intelligent field matching with fuzzy search for dropdowns
- Radio button auto-selection based on labels
- State abbreviation conversion (e.g., California → CA)
- Custom Q&A pair creation and management
- Q&A generation from extracted data
- Smart merge logic (preserves existing data)
- Visual feedback with field highlighting
- Secure local data storage
- Modern gradient UI design with 3 tabs

## Future Enhancements
- Multiple user profiles
- Data encryption
- Smart learning per website
- Export/import functionality
- Form validation warnings
