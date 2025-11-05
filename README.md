# AI Form Filler Assistant 🤖

An intelligent Chrome extension that automatically fills online forms using your pre-stored data and includes an AI chatbot to manage your information through natural language conversations.

## Features

✨ **One-Click Auto-Fill** - Automatically detect and fill form fields on any webpage
💾 **Smart Data Storage** - Store your personal information securely in Chrome's local storage
🤖 **AI Chatbot** - Query and update your data using natural language conversations
🎯 **Intelligent Field Matching** - Advanced algorithm to match your data with form fields
🎨 **Beautiful Interface** - Clean, modern popup design with easy navigation

## What's Included

- **Auto-Fill Tab**: One-click button to fill forms on the current page
- **My Data Tab**: Manage your personal information (name, email, phone, address, etc.)
- **AI Chat Tab**: Chat with the AI to query or update your stored data

## Installation

### Step 1: Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" using the toggle in the top right
3. Click "Load unpacked"
4. Select this project folder
5. The extension icon should appear in your Chrome toolbar

### Step 2: Set Up the Backend (for AI Chat)

The chatbot feature requires a backend server to communicate with OpenAI.

1. **Add OpenAI API Key** (required for chatbot):
   - Go to your Replit Secrets
   - Add a new secret: `OPENAI_API_KEY`
   - Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)

2. **Server is running automatically** at http://localhost:3000
   - The server starts when you open this Replit project
   - Check the Console tab to confirm it's running

## How to Use

### 1. Add Your Information

1. Click the extension icon in Chrome toolbar
2. Go to the "My Data" tab
3. Fill in your personal information
4. Click "Save Data"

### 2. Auto-Fill Forms

1. Navigate to any webpage with a form
2. Click the extension icon
3. Click "Fill Current Form" button
4. Watch as your information automatically populates the form fields!

### 3. Chat with Your Data

1. Go to the "AI Chat" tab
2. Ask questions like:
   - "What's my email address?"
   - "What information do I have stored?"
3. Update your data with commands like:
   - "Change my phone number to 555-1234"
   - "Update my address to 123 Main Street"

## Supported Data Fields

The extension can store and auto-fill these types of information:

- **Full Name** - Your complete name
- **Email** - Email address
- **Phone** - Phone number
- **Address** - Street address
- **City** - City name
- **State/Province** - State or province
- **Zip/Postal Code** - Postal code
- **Country** - Country name
- **Company** - Company name
- **Job Title** - Your job title/position

## How It Works

### Form Detection
The extension uses intelligent pattern matching to identify form fields on any webpage. It looks at:
- Field names
- Field IDs
- Placeholder text
- Aria labels
- Autocomplete attributes

### Field Matching
When you click "Fill Current Form", the extension:
1. Scans all input fields on the page
2. Matches them with your stored data using smart algorithms
3. Fills in the appropriate values
4. Highlights filled fields with a brief animation

### AI Chatbot
The chatbot uses OpenAI's GPT-4o-mini model to:
- Answer questions about your stored data
- Parse natural language update requests
- Extract and update specific fields intelligently

## Troubleshooting

### Extension Not Working

- Make sure you've loaded the extension in Chrome (`chrome://extensions/`)
- Check that Developer mode is enabled
- Try reloading the extension

### Auto-Fill Not Working

- Ensure you have saved your data in the "My Data" tab
- Some forms may use non-standard field names
- Try manually adjusting the data if some fields don't fill correctly

### Chatbot Not Responding

- Verify the backend server is running (check Replit console)
- Make sure `OPENAI_API_KEY` is set in your environment secrets
- Check the browser console for any error messages

## Privacy & Security

- All your data is stored **locally** in your Chrome browser using Chrome's Storage API
- Data is **never** sent to external servers except when using the AI chat feature
- The chatbot only sends data to OpenAI's API when you interact with it
- No data is collected or stored by the extension developers

## Development

### Project Structure

```
├── manifest.json          # Chrome extension manifest
├── popup.html            # Extension popup interface
├── popup.js              # Popup logic and UI handling
├── content.js            # Content script for form filling
├── background.js         # Background service worker
├── styles.css            # Styling for popup
├── server.js             # Backend API for chatbot
├── package.json          # Node.js dependencies
└── icons/                # Extension icons
```

### Technologies Used

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Chrome APIs**: Storage API, Tabs API, Scripting API, Runtime API
- **Backend**: Node.js, Express.js
- **AI**: OpenAI GPT-4o-mini
- **Manifest**: Chrome Extension Manifest V3

## Future Enhancements

- Multiple user profiles (work, personal, etc.)
- Encrypted data storage for sensitive information
- Smart learning to remember field mappings per website
- Data export/import for backup and portability
- Custom field templates
- Form validation warnings
- Browser sync across devices

## License

MIT License - Feel free to use and modify as needed!

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the browser console for error messages
3. Ensure all dependencies are installed correctly

---

Made with ❤️ using Replit
