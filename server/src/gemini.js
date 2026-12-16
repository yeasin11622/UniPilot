import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Free-tier models throw intermittent 503 "high demand" spikes,
// so each request walks down a fallback chain until one responds.
const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-flash-latest",
];

export async function generateAnswer(prompt) {
  let lastError;

  for (const model of MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { httpOptions: { timeout: 20000 } },
      });

      const answer = response.text;

      if (answer) return answer;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}
