import { GoogleGenAI } from '@google/genai';

import dotenv from 'dotenv';

dotenv.config({ path: "../.env" });

const genai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const getEmbedding = async (text) => {
  try {
    if (!text || !Array.isArray(text) || text.length === 0) {
      throw new Error('Invalid input: text must be a non-empty array');
    }

    const response = await genai.models.embedContent({
        model: 'gemini-embedding-001',
        contents: text
    })


    return response.embeddings;

  } catch (error) {

    console.error('Error generating batch embeddings:', error.message, text);
    throw error;
  }
};
