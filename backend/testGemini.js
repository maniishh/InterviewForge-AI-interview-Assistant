const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

async function run() {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: 'Say hello',
    });

    console.log(response.text);
  } catch (error) {
    console.log('STATUS:', error.status);
    console.log('MESSAGE:', error.message);
  }
}

run();
