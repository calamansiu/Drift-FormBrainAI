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

const userData = pgTable('user_data', {
  id: serial('id').primaryKey(),
  fullName: text('full_name'),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  zip: text('zip'),
  country: text('country'),
  company: text('company'),
  jobTitle: text('job_title'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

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

app.get('/api/user-data', async (req, res) => {
  try {
    const [data] = await db.select().from(userData).limit(1);
    res.json(data || {});
  } catch (error) {
    console.error('Error fetching user data:', error);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

app.post('/api/user-data', async (req, res) => {
  try {
    const { fullName, email, phone, address, city, state, zip, country, company, jobTitle } = req.body;
    
    const [existing] = await db.select().from(userData).limit(1);
    
    if (existing) {
      const [updated] = await db.update(userData)
        .set({
          fullName, email, phone, address, city, state, zip, country, company, jobTitle,
          updatedAt: new Date()
        })
        .where(eq(userData.id, existing.id))
        .returning();
      res.json(updated);
    } else {
      const [created] = await db.insert(userData)
        .values({ fullName, email, phone, address, city, state, zip, country, company, jobTitle })
        .returning();
      res.json(created);
    }
  } catch (error) {
    console.error('Error saving user data:', error);
    res.status(500).json({ error: 'Failed to save user data' });
  }
});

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

    const extractionPrompt = `You are an expert data extraction assistant. Your job is to carefully analyze text and extract ALL personal and professional information.

TEXT TO ANALYZE:
"""
${textData}
"""

EXTRACTION RULES:
1. Extract EVERY piece of information found, even if labels are informal
2. Look for URLs anywhere in the text - they are critical to capture
3. Parse common formats: "Label: Value", "Label Value", bullet points, etc.
4. For phone numbers, preserve the original format including country codes

FIELDS TO EXTRACT:
- fullName: Full name (first + last name combined)
- firstName: First name only
- lastName: Last name only  
- email: Email address (anything with @)
- phone: Phone/mobile number (with country code if present)
- address: Street address
- city: City name
- state: State, province, or region
- zip: Zip/postal code
- country: Country name
- company: Company, organization, or employer name
- jobTitle: Job title, role, or position

SOCIAL & WEB PROFILES (capture exact URLs):
- linkedinUrl: Any linkedin.com URL (profile, company page, etc.)
- websiteUrl: Personal website or portfolio
- twitterUrl: Twitter/X profile URL
- githubUrl: GitHub profile URL
- otherUrls: Any other URLs found

GENERATE Q&A PAIRS:
Create a question-answer pair for EACH extracted field. Examples:
- "What is their LinkedIn?" → "[exact URL]"
- "What is their phone number?" → "[phone with country code]"
- "What company do they work for?" → "[company name]"
- "What is their job title?" → "[title]"

RESPONSE FORMAT (valid JSON only):
{
  "extractedData": {
    "fullName": "John Smith",
    "email": "john@example.com",
    "linkedinUrl": "https://linkedin.com/in/johnsmith",
    ...only include fields that have values...
  },
  "questions": [
    {"question": "What is their full name?", "answer": "John Smith"},
    {"question": "What is their email address?", "answer": "john@example.com"},
    {"question": "What is their LinkedIn profile?", "answer": "https://linkedin.com/in/johnsmith"},
    ...one Q&A for each extracted field...
  ]
}

CRITICAL: Capture ALL URLs found in the text, especially LinkedIn profiles. Every URL should become a Q&A pair.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a data extraction assistant. Always respond with valid JSON only, no markdown or extra text.' },
        { role: 'user', content: extractionPrompt }
      ],
      temperature: 0.3,
      max_tokens: 1000,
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
    
    if (result.extractedData) {
      const [existing] = await db.select().from(userData).limit(1);
      const newData = result.extractedData;
      
      if (existing) {
        const mergedData = {};
        for (const key of ['fullName', 'email', 'phone', 'address', 'city', 'state', 'zip', 'country', 'company', 'jobTitle']) {
          mergedData[key] = (newData[key] && newData[key].toString().trim() !== '') 
            ? newData[key] 
            : existing[key];
        }
        mergedData.updatedAt = new Date();
        
        await db.update(userData)
          .set(mergedData)
          .where(eq(userData.id, existing.id));
      } else {
        await db.insert(userData).values(newData);
      }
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
