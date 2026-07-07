import { CONTRACT_VERSION, createSampleDailyPlan } from "@english-bootcamp/contracts";

export default function Home() {
  const plan = createSampleDailyPlan("demo-user");

  return (
    <main style={{ margin: "0 auto", maxWidth: 960, padding: "64px 32px" }}>
      <p style={{ color: "#6e6e73", margin: 0 }}>Contract {CONTRACT_VERSION}</p>
      <h1 style={{ fontSize: 44, letterSpacing: 0, margin: "12px 0" }}>English Bootcamp</h1>
      <p style={{ color: "#424245", fontSize: 18, lineHeight: 1.5, margin: "0 0 32px" }}>
        Today starts with a baseline listening and speaking loop.
      </p>
      <section aria-label="Sample daily plan">
        {plan.tasks.map((task) => (
          <div
            key={task.id}
            style={{
              alignItems: "center",
              borderTop: "1px solid #d2d2d7",
              display: "grid",
              gap: 16,
              gridTemplateColumns: "1fr auto",
              padding: "18px 0"
            }}
          >
            <div>
              <strong>{task.title}</strong>
              <div style={{ color: "#6e6e73", marginTop: 4 }}>{task.type}</div>
            </div>
            <span>{task.durationMinutes} min</span>
          </div>
        ))}
      </section>
    </main>
  );
}

