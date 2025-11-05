# AI Form Filler Chrome Extension

## Project Overview
An AI-powered Chrome extension that automatically fills online forms using pre-stored user data. Includes an integrated AI chatbot for natural language data management.

## Architecture

### Components
1. **Chrome Extension** (Manifest V3)
   - `manifest.json`: Extension configuration
   - `popup.html/js`: User interface with 4 tabs (Auto-Fill, Smart Extract, My Data, AI Chat)
   - `content.js`: Form detection, auto-fill logic with smart dropdown/radio support
   - `background.js`: Service worker for message handling
   - `styles.css`: Modern, gradient-based UI styling

2. **Backend Server** (Node.js + Express)
   - `server.js`: API endpoints for chatbot and data extraction
   - `/chat`: Conversational data queries and updates
   - `/extract`: LLM-powered data extraction with Q&A generation
   - Integrates with OpenAI GPT-4o-mini
   - Runs on port 3000

### Data Flow
1. User stores personal data in extension popup → Chrome Storage API
2. User clicks "Fill Form" → Content script detects fields → Auto-fills with stored data
3. User chats with AI → Request to backend → OpenAI API → Response with data updates

## Recent Changes
- 2025-11-05: Initial project setup
- Created complete Chrome extension structure
- Implemented backend chatbot server with OpenAI integration
- Added intelligent form field detection and matching
- Designed modern UI with tab-based navigation
- **NEW**: Added Smart Extract tab for AI-powered data extraction from unstructured text
- **NEW**: Enhanced dropdown and radio button auto-fill with fuzzy matching
- **NEW**: Added Q&A generation based on extracted data
- **NEW**: Implemented smart merge logic to preserve existing data during extraction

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
- AI chatbot for data queries and updates
- Q&A generation from extracted data
- Smart merge logic (preserves existing data)
- Visual feedback with field highlighting
- Secure local data storage
- Modern gradient UI design with 4 tabs

## Future Enhancements
- Multiple user profiles
- Data encryption
- Smart learning per website
- Export/import functionality
- Form validation warnings
