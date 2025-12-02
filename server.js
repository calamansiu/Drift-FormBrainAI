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
  res.json({ status: 'ok', message: 'AI Form Filler server is running' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Form Filler server running on http://0.0.0.0:${PORT}`);
  console.log(`Health check: http://0.0.0.0:${PORT}/health`);
  
  if (!process.env.OPENAI_API_KEY) {
    console.warn('\n⚠️  WARNING: OPENAI_API_KEY is not set!');
    console.warn('The Smart Extract feature will not work until you add the API key to your environment.\n');
  }
});
