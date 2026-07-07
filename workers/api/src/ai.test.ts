import test from "node:test";
import assert from "node:assert/strict";
import { handleAiRoute } from "./ai.ts";

test("validates mocked agent feedback before persistence", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/feedback/validate", {
    body: JSON.stringify({
      sessionId: "session_123",
      userId: "user_123",
      modality: "speaking",
      transcript: "I solve product problems.",
      scores: {
        fluency: 72,
        pronunciation: 70,
        naturalness: 68,
        grammar: 80
      },
      weaknesses: [
        {
          id: "weakness_123",
          kind: "speaking_latency",
          label: "Slow first response",
          status: "active"
        }
      ],
      suggestedAnswer: "I usually work through product problems with the team."
    }),
    method: "POST"
  }), {});
  const payload = await response?.json() as { ok: boolean };

  assert.equal(response?.status, 200);
  assert.equal(payload.ok, true);
});

test("invalid JSON returns a recoverable error", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/feedback/validate", {
    body: "{bad json",
    method: "POST"
  }), {});
  const payload = await response?.json() as { ok: boolean; code: string };

  assert.equal(response?.status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.code, "invalid_json");
});

test("invalid agent feedback returns validation error", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/feedback/validate", {
    body: JSON.stringify({
      sessionId: "session_123",
      userId: "user_123",
      modality: "speaking",
      transcript: "I solve product problems.",
      scores: {
        fluency: 101,
        pronunciation: 70,
        naturalness: 68,
        grammar: 80
      },
      weaknesses: [],
      suggestedAnswer: "Better answer"
    }),
    method: "POST"
  }), {});
  const payload = await response?.json() as { ok: boolean; code: string };

  assert.equal(response?.status, 422);
  assert.equal(payload.ok, false);
  assert.equal(payload.code, "validation_error");
});

test("TTS returns mock audio URL without exposing provider keys", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/tts", {
    body: JSON.stringify({ text: "What are you up to?", format: "mp3" }),
    method: "POST"
  }), {});
  const payload = await response?.json() as { ok: boolean; data: { provider: string; audioUrl: string } };

  assert.equal(response?.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.data.provider, "mock");
  assert.match(payload.data.audioUrl, /^data:audio\/mpeg;base64,/);
});

test("TTS can return an audio stream", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/tts/stream", {
    body: JSON.stringify({ text: "Listen once.", format: "mp3" }),
    method: "POST"
  }), {});
  const body = await response?.text();

  assert.equal(response?.status, 200);
  assert.equal(response?.headers.get("Content-Type"), "audio/mpeg");
  assert.equal(body, "mock:Listen once.");
});

test("Xiaomi TTS adapter calls provider server-side", async () => {
  let authorization = "";
  const response = await handleAiRoute(new Request("https://api.test/ai/tts", {
    body: JSON.stringify({ text: "Hello", voice: "mimo-v2.5" }),
    method: "POST"
  }), {
    XIAOMI_TTS_API_KEY: "secret-key",
    XIAOMI_TTS_ENDPOINT: "https://provider.test/tts"
  }, async (_input, init) => {
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    return new Response(new Uint8Array([1, 2, 3]), {
      headers: {
        "Content-Type": "audio/mpeg"
      }
    });
  });
  const payload = await response?.json() as { ok: boolean; data: { provider: string; audioBase64: string } };

  assert.equal(authorization, "Bearer secret-key");
  assert.equal(payload.ok, true);
  assert.equal(payload.data.provider, "xiaomi-mimo");
  assert.equal(payload.data.audioBase64, "AQID");
});

test("STT uses Whisper-compatible mock fallback", async () => {
  const response = await handleAiRoute(new Request("https://api.test/ai/stt", {
    body: JSON.stringify({ audioUrl: "https://example.com/audio.webm", language: "en" }),
    method: "POST"
  }), {});
  const payload = await response?.json() as { ok: boolean; data: { provider: string; transcript: string } };

  assert.equal(response?.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.data.provider, "mock");
  assert.match(payload.data.transcript, /Mock transcript/);
});
