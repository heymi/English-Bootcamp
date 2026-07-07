import {
  CONTRACT_VERSION,
  createCalibrationResult,
  createSampleDailyPlan,
  type AgentResponse,
  type CalibrationInput,
  type CalibrationResult,
  type DailyPlan
} from "@english-bootcamp/contracts";
import { persistCalibrationResult } from "./calibration.ts";
import { createDashboardFromRepository } from "./dashboard.ts";
import { handleAiRoute, type AiEnv } from "./ai.ts";
import { createListeningScriptResponse, persistListeningCompletion, validateListeningCompletion } from "./listening.ts";
import { getPhraseBrainItem, listPhraseBrain, reviewPhrase, validatePhraseReview } from "./phraseBrain.ts";
import { completeDayProgress, validateCompleteDay } from "./progress.ts";
import { createRepository } from "./repository.ts";
import { createSpeakingPromptResponse, persistSpeakingCompletion, validateSpeakingCompletion } from "./speaking.ts";

type Env = AiEnv & {
  DB?: D1Database;
};

function json<T>(body: T, init: ResponseInit = {}) {
  return Response.json(body, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      ...init.headers
    },
    status: init.status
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Origin": "*"
        },
        status: 204
      });
    }

    if (url.pathname === "/health") {
      return json({ ok: true, service: "english-bootcamp-api", contractVersion: CONTRACT_VERSION });
    }

    const aiResponse = await handleAiRoute(request, env);
    if (aiResponse) {
      return aiResponse;
    }

    if (url.pathname === "/contracts/sample-plan") {
      const userId = url.searchParams.get("userId") ?? "demo-user";
      const response: AgentResponse<DailyPlan> = {
        ok: true,
        data: createSampleDailyPlan(userId)
      };

      return json(response);
    }

    if (url.pathname === "/dashboard") {
      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const userId = url.searchParams.get("userId");
      if (!userId) {
        return json({ ok: false, error: "Missing userId" }, { status: 400 });
      }

      const dashboard = await createDashboardFromRepository(createRepository(env.DB), userId, url.searchParams.get("date") ?? undefined);
      if (!dashboard) {
        return json({ ok: false, error: "User not found" }, { status: 404 });
      }

      const response: AgentResponse<typeof dashboard> = {
        ok: true,
        data: dashboard
      };

      return json(response);
    }

    if (url.pathname === "/phrases" && request.method === "GET") {
      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const userId = url.searchParams.get("userId");
      if (!userId) {
        return json({ ok: false, error: "Missing userId" }, { status: 400 });
      }

      return json(await listPhraseBrain(createRepository(env.DB), userId));
    }

    if (url.pathname.startsWith("/phrases/") && request.method === "GET") {
      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const phraseId = decodeURIComponent(url.pathname.replace("/phrases/", ""));
      const response = await getPhraseBrainItem(createRepository(env.DB), phraseId);
      return json(response, { status: response.ok ? 200 : 404 });
    }

    if (url.pathname === "/phrases/review" && request.method === "POST") {
      const payload = await readJson(request);
      if (!payload.ok) {
        return json(payload, { status: 400 });
      }

      const validation = validatePhraseReview(payload.data);
      if (!validation.ok) {
        return json(validation, { status: 422 });
      }

      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      return json(await reviewPhrase(createRepository(env.DB), validation.data, new Date().toISOString()));
    }

    if (url.pathname === "/progress/complete-day" && request.method === "POST") {
      const payload = await readJson(request);
      if (!payload.ok) {
        return json(payload, { status: 400 });
      }

      const validation = validateCompleteDay(payload.data);
      if (!validation.ok) {
        return json(validation, { status: 422 });
      }

      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const result = await completeDayProgress(createRepository(env.DB), validation.data.userId, validation.data.date);
      return json(result, { status: result.ok ? 200 : 404 });
    }

    if (url.pathname === "/listening/script" && request.method === "GET") {
      const userId = url.searchParams.get("userId") ?? "demo-user";
      return json(createListeningScriptResponse(userId, url.searchParams.get("date") ?? undefined));
    }

    if (url.pathname === "/listening/complete" && request.method === "POST") {
      const payload = await readJson(request);
      if (!payload.ok) {
        return json(payload, { status: 400 });
      }

      const validation = validateListeningCompletion(payload.data);
      if (!validation.ok) {
        return json(validation, { status: 422 });
      }

      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const persisted = await persistListeningCompletion(createRepository(env.DB), validation.data, new Date().toISOString());
      return json({
        ok: true,
        data: persisted
      });
    }

    if (url.pathname === "/speaking/prompt" && request.method === "GET") {
      const userId = url.searchParams.get("userId") ?? "demo-user";
      return json(createSpeakingPromptResponse(userId, url.searchParams.get("date") ?? undefined));
    }

    if (url.pathname === "/speaking/complete" && request.method === "POST") {
      const payload = await readJson(request);
      if (!payload.ok) {
        return json(payload, { status: 400 });
      }

      const validation = validateSpeakingCompletion(payload.data);
      if (!validation.ok) {
        return json(validation, { status: 422 });
      }

      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const persisted = await persistSpeakingCompletion(createRepository(env.DB), validation.data, new Date().toISOString());
      return json({
        ok: true,
        data: persisted
      });
    }

    if (url.pathname === "/calibration" && request.method === "POST") {
      if (!env.DB) {
        return json({ ok: false, error: "D1 binding is not configured" }, { status: 503 });
      }

      const input = (await request.json()) as CalibrationInput;
      const calibration = createCalibrationResult(input);
      const persisted = await persistCalibrationResult(createRepository(env.DB), calibration);
      const response: AgentResponse<CalibrationResult & { persisted: typeof persisted }> = {
        ok: true,
        data: {
          ...calibration,
          persisted
        }
      };

      return json(response);
    }

    return json({ ok: false, error: "Not found" }, { status: 404 });
  }
} satisfies ExportedHandler<Env>;

export { persistCalibrationResult } from "./calibration.ts";
export { createDashboardFromRepository } from "./dashboard.ts";
export { handleAiRoute } from "./ai.ts";
export { persistListeningCompletion } from "./listening.ts";
export { persistSpeakingCompletion } from "./speaking.ts";
export { createRepository } from "./repository.ts";
