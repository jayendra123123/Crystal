import {
  aiStructuredResponseSchema,
  type AiStructuredResponse,
} from "@/lib/validations/ai";
import { ServiceError } from "@/services/employees.service";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const REQUEST_TIMEOUT_MS = 20_000;

export interface GroqChatMessage {
  role: "system" | "user";
  content: string;
}

async function callGroqOnce(
  apiKey: string,
  model: string,
  messages: GroqChatMessage[]
): Promise<AiStructuredResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 2048,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new ServiceError(
        "AI_RATE_LIMITED",
        "AI coaching service is temporarily rate-limited. Please wait a moment and try again.",
        429
      );
    }

    if (!response.ok) {
      throw new ServiceError(
        "AI_UPSTREAM_ERROR",
        `AI coaching service returned an error (HTTP ${response.status}). Please try again shortly.`,
        502
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };

    const rawContent = payload.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new ServiceError(
        "AI_INVALID_RESPONSE",
        "AI coaching service returned an empty response.",
        502
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      throw new ServiceError(
        "AI_INVALID_JSON",
        "AI coaching response could not be parsed as structured JSON.",
        502
      );
    }

    const validated = aiStructuredResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      console.error(
        "Groq structured validation error:",
        JSON.stringify(validated.error.issues)
      );
      throw new ServiceError(
        "AI_SCHEMA_MISMATCH",
        "AI coaching response failed structured validation. Please retry.",
        502
      );
    }

    return validated.data;
  } catch (err) {
    if (err instanceof ServiceError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ServiceError(
        "AI_TIMEOUT",
        "AI coaching request timed out. Please retry.",
        504
      );
    }
    throw new ServiceError(
      "AI_NETWORK_ERROR",
      "Unable to reach AI coaching service. Please try again later.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Calls the Groq API strictly on the server with timeout, rate-limit handling,
 * automatic retry on transient formatting issues, and Zod structured-output validation.
 */
export async function generateStructuredCoachInsights(
  messages: GroqChatMessage[]
): Promise<AiStructuredResponse> {
  if (typeof window !== "undefined") {
    throw new Error("Groq client must never run in the browser.");
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new ServiceError(
      "AI_NOT_CONFIGURED",
      "AI Performance Coach is not configured on the server.",
      503
    );
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

  try {
    return await callGroqOnce(apiKey, model, messages);
  } catch (err) {
    if (
      err instanceof ServiceError &&
      (err.code === "AI_INVALID_JSON" ||
        err.code === "AI_SCHEMA_MISMATCH" ||
        err.code === "AI_INVALID_RESPONSE" ||
        err.code === "AI_UPSTREAM_ERROR")
    ) {
      return await callGroqOnce(apiKey, model, messages);
    }
    throw err;
  }
}
