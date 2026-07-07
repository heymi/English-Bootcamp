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
import { createRepository } from "./repository.ts";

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
export { createRepository } from "./repository.ts";
