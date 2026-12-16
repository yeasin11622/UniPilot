import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      // v1 is the SDK default but is missing newer models/aliases,
      // and the free tier serves v1beta more reliably.
      httpOptions: { apiVersion: "v1beta", timeout: 20000 },
    })
  : null;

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
      });

      const answer = response.text;

      if (answer) return answer;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

// Streams the answer chunk by chunk. Models are tried in order until
// one starts producing text; once streaming has begun, failures are final.
export async function generateAnswerStream(prompt, onChunk) {
  let lastError;

  for (const model of MODELS) {
    let stream;

    try {
      stream = await ai.models.generateContentStream({
        model,
        contents: prompt,
      });
    } catch (error) {
      lastError = error;
      continue;
    }

    try {
      let sent = false;

      for await (const chunk of stream) {
        const text = chunk.text;

        if (text) {
          sent = true;
          onChunk(text);
        }
      }

      if (sent) return;

      lastError = new Error("Gemini returned an empty response.");
    } catch (error) {
      if (sent) throw error;

      lastError = error;
    }
  }

  throw lastError;
}
