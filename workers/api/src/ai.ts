import {
  validateAiFeedback,
  validateSttInput,
  validateTtsInput,
  type AgentResponse,
  type SttResult,
  type TtsResult
} from "@english-bootcamp/contracts";

export type AiEnv = {
  XIAOMI_TTS_API_KEY?: string;
  XIAOMI_TTS_ENDPOINT?: string;
  WHISPER_STT_API_KEY?: string;
  WHISPER_STT_ENDPOINT?: string;
};

type FetchLike = typeof fetch;

export async function handleAiRoute(request: Request, env: AiEnv, fetcher: FetchLike = fetch): Promise<Response | null> {
  const url = new URL(request.url);

  if (url.pathname === "/ai/feedback/validate" && request.method === "POST") {
    const payload = await readJson(request);
    if (!payload.ok) {
      return json(payload, 400);
    }

    const validation = validateAiFeedback(payload.data);
    return json(validation, validation.ok ? 200 : 422);
  }

  if (url.pathname === "/ai/tts" && request.method === "POST") {
    const payload = await readJson(request);
    if (!payload.ok) {
      return json(payload, 400);
    }

    const validation = validateTtsInput(payload.data);
    if (!validation.ok) {
      return json(validation, 422);
    }

    const result = await synthesizeSpeech(validation.data, env, fetcher);
    return json({ ok: true, data: result } satisfies AgentResponse<TtsResult>);
  }

  if (url.pathname === "/ai/tts/stream" && request.method === "POST") {
    const payload = await readJson(request);
    if (!payload.ok) {
      return json(payload, 400);
    }

    const validation = validateTtsInput(payload.data);
    if (!validation.ok) {
      return json(validation, 422);
    }

    return streamSpeech(validation.data, env, fetcher);
  }

  if (url.pathname === "/ai/stt" && request.method === "POST") {
    const payload = await readJson(request);
    if (!payload.ok) {
      return json(payload, 400);
    }

    const validation = validateSttInput(payload.data);
    if (!validation.ok) {
      return json(validation, 422);
    }

    const result = await transcribeSpeech(validation.data, env, fetcher);
    return json({ ok: true, data: result } satisfies AgentResponse<SttResult>);
  }

  return null;
}

async function streamSpeech(input: { text: string; voice?: string; format?: "mp3" | "wav" }, env: AiEnv, fetcher: FetchLike): Promise<Response> {
  const contentType = input.format === "wav" ? "audio/wav" : "audio/mpeg";

  if (!env.XIAOMI_TTS_API_KEY || !env.XIAOMI_TTS_ENDPOINT) {
    return new Response(new TextEncoder().encode(`mock:${input.text}`), {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": contentType
      }
    });
  }

  const response = await callXiaomiTts(input, env, fetcher);

  if (!response.ok) {
    return new Response(new TextEncoder().encode("mock:tts-provider-error"), {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": contentType
      }
    });
  }

  return new Response(response.body, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": response.headers.get("Content-Type") ?? contentType
    }
  });
}

async function synthesizeSpeech(input: { text: string; voice?: string; format?: "mp3" | "wav" }, env: AiEnv, fetcher: FetchLike): Promise<TtsResult> {
  if (!env.XIAOMI_TTS_API_KEY || !env.XIAOMI_TTS_ENDPOINT) {
    return {
      provider: "mock",
      contentType: input.format === "wav" ? "audio/wav" : "audio/mpeg",
      audioUrl: `data:${input.format === "wav" ? "audio/wav" : "audio/mpeg"};base64,${btoa(`mock:${input.text}`)}`
    };
  }

  const response = await callXiaomiTts(input, env, fetcher);

  if (!response.ok) {
    return {
      provider: "mock",
      contentType: "audio/mpeg",
      audioUrl: `data:audio/mpeg;base64,${btoa("mock:tts-provider-error")}`
    };
  }

  const contentType = response.headers.get("Content-Type") ?? "audio/mpeg";
  const audioBase64 = arrayBufferToBase64(await response.arrayBuffer());

  return {
    provider: "xiaomi-mimo",
    contentType,
    audioBase64
  };
}

async function transcribeSpeech(input: { audioUrl?: string; audioBase64?: string; language?: "en" | "zh" | "auto" }, env: AiEnv, fetcher: FetchLike): Promise<SttResult> {
  if (!env.WHISPER_STT_API_KEY || !env.WHISPER_STT_ENDPOINT) {
    return {
      provider: "mock",
      transcript: "Mock transcript for the speaking baseline.",
      confidence: 0.75
    };
  }

  const response = await fetcher(env.WHISPER_STT_ENDPOINT, {
    body: JSON.stringify({
      audio: input.audioBase64,
      audio_url: input.audioUrl,
      language: input.language ?? "auto"
    }),
    headers: {
      Authorization: `Bearer ${env.WHISPER_STT_API_KEY}`,
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  if (!response.ok) {
    return {
      provider: "mock",
      transcript: "Mock transcript after STT provider error.",
      confidence: 0.5
    };
  }

  const payload = await response.json() as { text?: unknown; transcript?: unknown };
  const transcript = typeof payload.transcript === "string" ? payload.transcript : payload.text;

  return {
    provider: "whisper-compatible",
    transcript: typeof transcript === "string" ? transcript : "",
    confidence: 0.9
  };
}

async function callXiaomiTts(input: { text: string; voice?: string; format?: "mp3" | "wav" }, env: Required<Pick<AiEnv, "XIAOMI_TTS_API_KEY" | "XIAOMI_TTS_ENDPOINT">>, fetcher: FetchLike) {
  return fetcher(env.XIAOMI_TTS_ENDPOINT, {
    body: JSON.stringify({
      format: input.format ?? "mp3",
      text: input.text,
      voice: input.voice ?? "mimo-v2.5"
    }),
    headers: {
      Authorization: `Bearer ${env.XIAOMI_TTS_API_KEY}`,
      "Content-Type": "application/json"
    },
    method: "POST"
  });
}

async function readJson(request: Request): Promise<AgentResponse<unknown>> {
  try {
    return {
      ok: true,
      data: await request.json()
    };
  } catch {
    return {
      ok: false,
      code: "invalid_json",
      error: "Request body must be valid JSON"
    };
  }
}

function json<T>(body: T, status = 200) {
  return Response.json(body, {
    headers: {
      "Access-Control-Allow-Origin": "*"
    },
    status
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}
