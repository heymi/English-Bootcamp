import { CONTRACT_VERSION, createSampleDailyPlan, type AgentResponse, type DailyPlan } from "@english-bootcamp/contracts";

type Env = {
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

    if (url.pathname === "/health") {
      return json({ ok: true, service: "english-bootcamp-api", contractVersion: CONTRACT_VERSION });
    }

    if (url.pathname === "/contracts/sample-plan") {
      const userId = url.searchParams.get("userId") ?? "demo-user";
      const response: AgentResponse<DailyPlan> = {
        ok: true,
        data: createSampleDailyPlan(userId)
      };

      return json(response);
    }

    return json({ ok: false, error: "Not found" }, { status: 404 });
  }
} satisfies ExportedHandler<Env>;

export { createRepository } from "./repository";
