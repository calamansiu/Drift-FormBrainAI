import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { pgTable, text, serial, timestamp } from 'drizzle-orm/pg-core';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set');
}

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

const qaPairs = pgTable('qa_pairs', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

const app = express();
const PORT = 5000;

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

app.get('/api/qa-pairs', async (req, res) => {
  try {
    const pairs = await db.select().from(qaPairs).orderBy(qaPairs.createdAt);
    res.json(pairs);
  } catch (error) {
    console.error('Error fetching Q&A pairs:', error);
    res.status(500).json({ error: 'Failed to fetch Q&A pairs' });
  }
});

app.post('/api/qa-pairs', async (req, res) => {
  try {
    const { question, answer } = req.body;
    
    if (!question || !answer) {
      return res.status(400).json({ error: 'Question and answer are required' });
    }
    
    const [created] = await db.insert(qaPairs)
      .values({ question, answer })
      .returning();
    res.json(created);
  } catch (error) {
    console.error('Error creating Q&A pair:', error);
    res.status(500).json({ error: 'Failed to create Q&A pair' });
  }
});

app.delete('/api/qa-pairs/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(qaPairs).where(eq(qaPairs.id, id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting Q&A pair:', error);
    res.status(500).json({ error: 'Failed to delete Q&A pair' });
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

    const extractionPrompt = `You are an expert data extraction assistant specialized in parsing personal and professional information from unstructured text.

TASK: Analyze the text below and extract ALL information as Question-Answer pairs that can be used to fill online forms.

TEXT TO ANALYZE:
"""
${textData}
"""

EXTRACTION GUIDELINES:

1. PERSONAL INFORMATION - Extract and create Q&A pairs for:
   - Full name, first name, last name
   - Email addresses (work, personal)
   - Phone numbers (with country codes if present)
   - Physical addresses (street, city, state/province, zip/postal code, country)

2. PROFESSIONAL INFORMATION - Extract and create Q&A pairs for:
   - Current company/organization name
   - Job title/position/role
   - Department
   - Work experience details
   - Skills and expertise

3. SOCIAL PROFILES & URLS - CRITICAL: Extract ALL URLs found:
   - LinkedIn profile URL
   - Twitter/X profile URL
   - GitHub profile URL
   - Personal website/portfolio
   - Company website
   - Any other URLs or links

4. ADDITIONAL DATA - Extract any other useful information:
   - Education (school, degree, graduation year)
   - Certifications
   - Languages spoken
   - Location/timezone
   - Bio/summary

QUESTION FORMATTING RULES:
- Use simple, direct questions that match common form field labels
- Examples: "What is your email?", "What is your phone number?", "What is your LinkedIn profile?"
- For each piece of data, create a clear question that a form might ask

RESPONSE FORMAT (valid JSON only):
{
  "qaPairs": [
    {"question": "What is your full name?", "answer": "John Smith"},
    {"question": "What is your first name?", "answer": "John"},
    {"question": "What is your last name?", "answer": "Smith"},
    {"question": "What is your email?", "answer": "john@example.com"},
    {"question": "What is your phone number?", "answer": "+1 555-123-4567"},
    {"question": "What is your LinkedIn profile?", "answer": "https://linkedin.com/in/johnsmith"},
    {"question": "What company do you work for?", "answer": "Acme Corp"},
    {"question": "What is your job title?", "answer": "Software Engineer"},
    {"question": "What city do you live in?", "answer": "San Francisco"},
    {"question": "What is your address?", "answer": "123 Main St"},
    ...continue for all extracted data...
  ]
}

IMPORTANT:
- Extract EVERY piece of information, no matter how small
- Capture ALL URLs exactly as they appear
- Create separate Q&A pairs for combined data (e.g., split full name into first/last)
- Preserve original formatting for phone numbers, addresses, URLs
- Do not skip any data - if it's in the text, create a Q&A pair for it`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a data extraction assistant. Extract all information from text and format as Q&A pairs. Always respond with valid JSON only.' },
        { role: 'user', content: extractionPrompt }
      ],
      temperature: 0.2,
      max_tokens: 2000,
      response_format: { type: "json_object" }
    });

    const aiResponse = completion.choices[0].message.content;
    
    let result;
    try {
      result = JSON.parse(aiResponse);
    } catch (parseError) {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in response');
      }
      const cleanedJson = jsonMatch[0]
        .replace(/[\x00-\x1F\x7F]/g, ' ')
        .replace(/,\s*}/g, '}')
        .replace(/,\s*]/g, ']');
      result = JSON.parse(cleanedJson);
    }
    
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
  console.log(`OpenAI API Key: ${process.env.OPENAI_API_KEY ? 'Configured' : 'NOT SET'}`);
});
