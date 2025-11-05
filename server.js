import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

app.post('/chat', async (req, res) => {
  try {
    const { message, userData } = req.body;

    const openai = getOpenAIClient();
    
    if (!openai) {
      return res.status(500).json({
        reply: 'OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment secrets.',
        error: true
      });
    }

    const systemPrompt = `You are a helpful AI assistant for a form-filling Chrome extension. 
The user has stored the following personal data:
${JSON.stringify(userData, null, 2)}

Your role is to:
1. Answer questions about the user's stored data
2. Help update their information when they request changes
3. Provide helpful suggestions about their data

When the user wants to update their data, extract the new values and respond with a JSON object containing ONLY the updated fields.

For example:
- If user says "change my email to john@example.com", extract: {"email": "john@example.com"}
- If user says "update my phone to 555-1234", extract: {"phone": "555-1234"}
- If user asks "what's my email?", just provide the information conversationally

The data fields available are:
- fullName: Full name
- email: Email address
- phone: Phone number
- address: Street address
- city: City
- state: State/Province
- zip: Zip/Postal code
- country: Country
- company: Company name
- jobTitle: Job title

Be conversational, friendly, and helpful.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const aiResponse = completion.choices[0].message.content;

    const updatePattern = /\{[^}]*"(fullName|email|phone|address|city|state|zip|country|company|jobTitle)"[^}]*\}/;
    const match = aiResponse.match(updatePattern);

    let updatedData = null;
    let reply = aiResponse;

    if (match) {
      try {
        const extracted = JSON.parse(match[0]);
        updatedData = { ...userData, ...extracted };
        reply = aiResponse.replace(match[0], '').trim() || 'I\'ve updated your information!';
      } catch (e) {
        console.error('Failed to parse update:', e);
      }
    }

    res.json({
      reply: reply,
      updatedData: updatedData
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      reply: 'Sorry, I encountered an error processing your request. Please try again.',
      error: true
    });
  }
});

app.post('/extract', async (req, res) => {
  try {
    const { textData } = req.body;

    const openai = getOpenAIClient();
    
    if (!openai) {
      return res.status(500).json({
        error: 'OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment secrets.'
      });
    }

    const extractionPrompt = `You are a data extraction assistant. Analyze the following text and extract structured personal information.

Text to analyze:
${textData}

Extract the following fields if present:
- fullName: Person's full name
- email: Email address
- phone: Phone number
- address: Street address
- city: City name
- state: State or province
- zip: Zip or postal code
- country: Country name
- company: Company or organization name
- jobTitle: Job title or position

Also, generate 3-5 common questions that someone might ask about this person based on the extracted data, and provide answers based on the text.

Respond with a JSON object in this exact format:
{
  "extractedData": {
    "fullName": "...",
    "email": "...",
    ...
  },
  "questions": [
    {"question": "What is their email?", "answer": "..."},
    {"question": "Where do they work?", "answer": "..."}
  ]
}

Only include fields that you find in the text. Leave out fields that aren't present.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a data extraction assistant. Respond only with valid JSON.' },
        { role: 'user', content: extractionPrompt }
      ],
      temperature: 0.3,
      max_tokens: 1000
    });

    const aiResponse = completion.choices[0].message.content;
    
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const result = JSON.parse(jsonMatch[0]);
    
    res.json(result);

  } catch (error) {
    console.error('Extract error:', error);
    res.status(500).json({
      error: 'Failed to extract data. Please try again.',
      details: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Form Filler chatbot server is running' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Form Filler chatbot server running on http://0.0.0.0:${PORT}`);
  console.log(`Health check: http://0.0.0.0:${PORT}/health`);
  
  if (!process.env.OPENAI_API_KEY) {
    console.warn('\n⚠️  WARNING: OPENAI_API_KEY is not set!');
    console.warn('The chatbot will not work until you add the API key to your environment.\n');
  }
});
