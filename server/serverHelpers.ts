import { GoogleGenAI } from "@google/genai";

// Helper to parse base64 image data and mime type
export function parseImageData(rawImage: any): { mimeType: string; data: string } | null {
  if (!rawImage) return null;
  if (typeof rawImage === "object" && rawImage.data) {
    let mime = rawImage.mimeType || "image/jpeg";
    let data = String(rawImage.data);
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
    // Clean raw base64 string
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
export function clientDisconnectSignal(req: any, res: any): AbortSignal {
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}

export function rejectInvalid(res: any, error: string) {
  return res.status(400).json({ success: false, errorType: "INVALID_REQUEST", error });
}

/** Gemini call with a real abort on timeout or caller disconnect (not a Promise.race that keeps billing). */
export async function geminiWithTimeout(
  ai: any,
  params: any,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<any> {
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
