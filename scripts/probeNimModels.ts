import { z } from "zod";

const ProbeSchema = z.object({ ok: z.boolean(), echo: z.string() });
const schema = z.toJSONSchema(ProbeSchema, { target: "draft-2020-12" });

const base = (process.env.NVIDIA_NIM_BASE_URL ?? "https://integrate.api.nvidia.com/v1").replace(/\/$/, "");
const key = process.env.NVIDIA_NIM_API_KEY;
const primary = process.env.NVIDIA_NIM_PRIMARY_MODEL ?? "nvidia/nemotron-3.5-bolt-e4b";
const fallback = process.env.NVIDIA_NIM_FALLBACK_MODEL ?? "meta/llama-3.3-70b-instruct";
const models = [...new Set([primary, "nvidia/nemotron-3.5-lightning-30b-a3b", fallback])];

async function probe(modelId: string) {
  const t = Date.now();
  const row = { modelId, httpStatus: 0, latencyMs: 0, jsonValid: false, error: "" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: modelId,
        temperature: 0,
        max_tokens: 200,
        messages: [{ role: "user", content: 'Return JSON with ok=true and echo="hi".' }],
        response_format: { type: "json_schema", json_schema: { name: "probe", schema } },
      }),
      signal: ctrl.signal,
    });
    row.httpStatus = res.status;
    if (!res.ok) {
      row.error = `HTTP ${res.status}`;
    } else {
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = (data.choices?.[0]?.message?.content ?? "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/```(?:json)?/gi, "")
        .trim();
      try {
        row.jsonValid = ProbeSchema.safeParse(JSON.parse(raw)).success;
        if (!row.jsonValid) row.error = "schema mismatch";
      } catch {
        row.error = "invalid JSON";
      }
    }
  } catch (e) {
    row.error = e instanceof Error ? e.name : "error";
  } finally {
    clearTimeout(timer);
    row.latencyMs = Date.now() - t;
  }
  return row;
}

(async () => {
  if (!key) {
    console.error("NVIDIA_NIM_API_KEY is not set");
    process.exit(1);
  }
  const rows = [];
  for (const m of models) rows.push(await probe(m));
  console.table(rows);
  process.exit(rows.some((r) => r.httpStatus === 200 && r.jsonValid) ? 0 : 1);
})();
