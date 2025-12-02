# AI Form Filler Chrome Extension

## Project Overview
An AI-powered Chrome extension that automatically fills online forms using stored Q&A pairs. Features smart data extraction from unstructured text and intelligent form field matching.

## Architecture

### Components
1. **Chrome Extension** (Manifest V3)
   - `manifest.json`: Extension configuration
   - `popup.html/js`: User interface with 3 tabs (Auto-Fill, Smart Extract, My Data)
   - `content.js`: Smart form detection and auto-fill with Q&A matching
   - `background.js`: Service worker for message handling
   - `styles.css`: Modern, gradient-based UI styling

2. **Backend Server** (Node.js + Express)
   - `server.js`: API endpoints for data management and extraction
   - `/api/qa-pairs`: GET/POST/DELETE Q&A data pairs
   - `/extract`: LLM-powered data extraction with Q&A generation
   - Integrates with OpenAI GPT-4o-mini
   - Runs on port 5000

3. **Database** (PostgreSQL with Drizzle ORM)
   - `qa_pairs` table: Stores all user data as question-answer pairs
   - Uses Neon serverless driver for database connections

### Data Flow
1. User stores data as Q&A pairs manually or via Smart Extract
2. Smart Extract: Paste text → AI extracts Q&A pairs → User saves to database
3. Auto-Fill: Fetches Q&A pairs → Matches questions to form field labels → Fills forms

## Recent Changes
- 2025-12-02: **Unified Data Model** - All data now stored as Q&A pairs (removed separate userData table)
  - Simplified "My Data" tab - just Q&A pairs that users can add/edit/delete
  - Improved AI extraction prompt - extracts comprehensive Q&A pairs from any text
  - Smart form matching - matches Q&A questions to form field labels using keyword analysis
  - Support for LinkedIn URLs, social profiles, and all types of personal/professional data

## Configuration

### Environment Variables
- `OPENAI_API_KEY`: Required for Smart Extract AI functionality
  - Get from: https://platform.openai.com/api-keys
  - Add to Replit Secrets

### Workflow
- **chatbot-server**: Runs the backend API on port 5000
  - Command: `npm start`
  - Status: Should be running for Smart Extract features

## Tech Stack
- Chrome Extension Manifest V3
- Vanilla JavaScript (no frameworks)
- Node.js + Express.js
- OpenAI API (GPT-4o-mini)
- PostgreSQL + Drizzle ORM
- HTML5/CSS3

## Installation for Users
1. Load extension in Chrome: `chrome://extensions/` → Enable Developer Mode → Load Unpacked
2. Add OPENAI_API_KEY to environment (for Smart Extract features)
3. Backend server runs automatically

## Key Features
- **Smart Q&A Matching**: Matches form fields to stored Q&A pairs using intelligent keyword analysis
- **AI Data Extraction**: Extract structured Q&A pairs from any unstructured text (resumes, bios, emails, etc.)
- **Universal Form Support**: Works with any form by matching field labels to questions
- **One-Click Auto-Fill**: Fill forms instantly with stored data
- **Manual Data Entry**: Add custom Q&A pairs for any information
- **Social Profile Support**: Extracts and stores LinkedIn, Twitter, GitHub URLs
- **Visual Feedback**: Highlights filled fields for confirmation
- **Secure Storage**: Data stored in PostgreSQL database
- **Save All Feature**: Quickly save all extracted Q&A pairs at once

## How Form Matching Works
1. Extension analyzes each form field's label, placeholder, name, and ID
2. Compares field keywords against stored Q&A questions
3. Uses synonym mapping (e.g., "mobile" = "phone" = "telephone")
4. Scores matches and fills fields with best-matching answers
5. Handles select dropdowns, radio buttons, and checkboxes

## Future Enhancements
- Multiple user profiles
- Data encryption
- Export/import functionality
- Form template recognition
- Batch form filling
