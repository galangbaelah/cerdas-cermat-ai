import { GoogleGenAI } from "@google/genai";
import type { Request, Response } from "express";

export interface ParsedImagePayload {
  mimeType: string;
  data: string;
}

// Helper to parse base64 image data and mime type
export function parseImageData(rawImage: unknown): ParsedImagePayload | null {
  if (!rawImage) return null;
  if (typeof rawImage === "object" && "data" in rawImage) {
    const obj = rawImage as { mimeType?: unknown; data?: unknown };
    if (!obj.data) return null;
    let mime = typeof obj.mimeType === "string" && obj.mimeType.trim() ? obj.mimeType : "image/jpeg";
    let data = String(obj.data);
    if (data.startsWith("data:")) {
      const match = data.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mime = match[1];
        data = match[2];
      }
    }
    return { mimeType: mime, data };
  }
  if (typeof rawImage === "string") {
    if (rawImage.startsWith("data:")) {
      const match = rawImage.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mimeType: match[1], data: match[2] };
      }
    }
    const cleanData = rawImage.replace(/\s/g, "");
    return { mimeType: "image/jpeg", data: cleanData };
  }
  return null;
}

// Lazy-initialize Gemini client (server-side only)
let genAIClient: GoogleGenAI | null = null;
export function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing");
    }
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Abort upstream AI work when the client disconnects mid-request, so a
// closed tab / aborted prefetch stops burning provider tokens.
export function clientDisconnectSignal(_req: Request, res: Response): AbortSignal {
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}

export function rejectInvalid(res: Response, error: string): Response {
  return res.status(400).json({ success: false, errorType: "INVALID_REQUEST", error });
}

type GenerateContentParams = Parameters<GoogleGenAI["models"]["generateContent"]>[0];
type GenerateContentResult = Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>;

/** Gemini call with a real abort on timeout or caller disconnect (not a Promise.race that keeps billing). */
export async function geminiWithTimeout(
  ai: GoogleGenAI,
  params: GenerateContentParams,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<GenerateContentResult> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await ai.models.generateContent({
      ...params,
      config: { ...(params.config || {}), abortSignal: controller.signal },
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
