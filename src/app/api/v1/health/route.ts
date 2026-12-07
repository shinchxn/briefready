export async function GET(): Promise<Response> {
  const hasApiKey = Boolean(
    process.env.NVIDIA_NIM_API_KEY &&
      !process.env.NVIDIA_NIM_API_KEY.includes("your-key")
  );

  const primaryModel =
    process.env.NVIDIA_NIM_PRIMARY_MODEL || "nvidia/nemotron-3.5-bolt-e4b";
  const fallbackModel =
    process.env.NVIDIA_NIM_FALLBACK_MODEL ||
    "nvidia/nemotron-3.5-lightning-30b-a3b";

  return Response.json(
    {
      ok: true,
      status: "ok",
      mode: hasApiKey ? "cloud_enabled" : "offline_only",
      provider: "nvidia_nim",
      primaryModel,
      fallbackModel,
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}