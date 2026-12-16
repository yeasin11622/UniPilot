import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

const geminiKey = process.env.GEMINI_API_KEY;
const openRouterKey = process.env.OPENROUTER_API_KEY;

const gemini = geminiKey
  ? new GoogleGenAI({
      apiKey: geminiKey,
      // v1 is the SDK default but is missing newer models/aliases,
      // and the free tier serves v1beta more reliably.
      httpOptions: { apiVersion: "v1beta", timeout: 20000 },
    })
  : null;

const openRouter = openRouterKey
  ? new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: openRouterKey,
      defaultHeaders: {
        "HTTP-Referer": "https://uni-pilot-phi.vercel.app",
        "X-Title": "UniPilot",
      },
      timeout: 20000,
    })
  : null;

// Free-tier capacity flaps by the minute on every provider, so each
// request walks a chain until one answers: OpenRouter models first,
// the Gemini free tier behind them.
const OPENROUTER_MODELS = [
  "z-ai/glm-5.3:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
];

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-flash-latest",
];

// Options served to the model picker in the chat composer.
export const MODEL_OPTIONS = [
  { id: "auto", label: "Auto (best available)" },
  { id: "z-ai/glm-5.3:free", label: "GLM 5.3" },
  { id: "google/gemma-4-31b-it:free", label: "Gemma 4 31B" },
  { id: "nvidia/nemotron-3.5-lightning:free", label: "Nemotron 3.5 Lightning" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
];

export function aiConfigured() {
  return Boolean(gemini || openRouter);
}

function buildChain(requestedModel) {
  const chain = [];

  if (requestedModel && requestedModel !== "auto") {
    if (OPENROUTER_MODELS.includes(requestedModel)) {
      chain.push({ provider: "openrouter", model: requestedModel });
    } else if (GEMINI_MODELS.includes(requestedModel)) {
      chain.push({ provider: "gemini", model: requestedModel });
    }
  }

  for (const model of OPENROUTER_MODELS) {
    if (!chain.some((entry) => entry.model === model)) {
      chain.push({ provider: "openrouter", model });
    }
  }

  for (const model of GEMINI_MODELS) {
    if (!chain.some((entry) => entry.model === model)) {
      chain.push({ provider: "gemini", model });
    }
  }

  return chain;
}

async function streamFromOpenRouter(model, prompt, onChunk, timeoutMs) {
  const stream = await openRouter.chat.completions.create(
    {
      model,
      messages: [{ role: "user", content: prompt }],
      stream: true,
    },
    timeoutMs ? { timeout: timeoutMs } : undefined
  );

  let sent = false;

  for await (const chunk of stream) {
    const text = chunk.choices?.[0]?.delta?.content;

    if (text) {
      sent = true;
      onChunk(text);
    }
  }

  return sent;
}

async function streamFromGemini(model, prompt, onChunk, timeoutMs) {
  const stream = await gemini.models.generateContentStream({
    model,
    contents: prompt,
    config: timeoutMs ? { httpOptions: { timeout: timeoutMs } } : undefined,
  });

  let sent = false;

  for await (const chunk of stream) {
    const text = chunk.text;

    if (text) {
      sent = true;
      onChunk(text);
    }
  }

  return sent;
}

export async function generateAnswerStream(
  prompt,
  onChunk,
  requestedModel,
  timeoutMs
) {
  let lastError;

  for (const entry of buildChain(requestedModel)) {
    try {
      const sent =
        entry.provider === "openrouter"
          ? await streamFromOpenRouter(
              entry.model,
              prompt,
              onChunk,
              timeoutMs
            )
          : await streamFromGemini(entry.model, prompt, onChunk, timeoutMs);

      if (sent) return;

      lastError = new Error(`${entry.model} returned an empty response.`);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

// Quiz answers must parse into strict JSON, so models are raced in
// pairs and the first response passing `validate` wins — free-tier
// capacity flaps by the minute, and walking every model serially can
// leave a request waiting for many minutes.
const OPENROUTER_ATTEMPT_MS = 60000;
const GEMINI_ATTEMPT_MS = 45000;

export async function generateValidatedAnswer(
  prompt,
  { model, validate }
) {
  const chain = buildChain(model);
  let lastError;

  const attempt = async (entry) => {
    let answer = "";

    const timeoutMs =
      entry.provider === "openrouter"
        ? OPENROUTER_ATTEMPT_MS
        : GEMINI_ATTEMPT_MS;

    const sent =
      entry.provider === "openrouter"
        ? await streamFromOpenRouter(
            entry.model,
            prompt,
            (text) => {
              answer += text;
            },
            timeoutMs
          )
        : await streamFromGemini(
            entry.model,
            prompt,
            (text) => {
              answer += text;
            },
            timeoutMs
          );

    if (!sent) {
      throw new Error(`${entry.model} returned an empty response.`);
    }

    const validated = validate(answer);

    if (!validated) {
      throw new Error(`${entry.model} returned an unusable response.`);
    }

    return validated;
  };

  for (let i = 0; i < chain.length; i += 2) {
    try {
      return await Promise.any(
        chain.slice(i, i + 2).map(attempt)
      );
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}
