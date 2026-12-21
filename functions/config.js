const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const BLANK_HEADERS = {
  "Cache-Control": "no-store",
};

function parseLooseConfig(rawValue) {
  let cleaned = String(rawValue || "").trim();
  if (!cleaned) {
    throw new Error("Empty configuration string.");
  }

  // Extract `{ ... }` if wrapped in a JS declaration like `const cfg = { ... };`
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  // Quote unquoted object keys like `apiKey: "..."` -> `"apiKey": "..."`
  const jsonNormalized = cleaned.replace(
    /([{,]\s*)([A-Za-z0-9_$]+)\s*:/g,
    '$1"$2":'
  );

  const parsed = JSON.parse(jsonNormalized);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Configuration must be a JSON object.");
  }
  return parsed;
}

function getElevenLabsConfig(env) {
  const raw =
    env.GOMUTION_ElevenLab_Vioce_Config ||
    env.GOMUTION_ELEVENLAB_VOICE_CONFIG ||
    env.ELEVENLABS_API_KEY;

  if (!raw || typeof raw !== "string") return null;

  try {
    const parsed = parseLooseConfig(raw);
    const apiKey = String(
      parsed.evenlab_apikey || parsed.elevenlab_apikey || parsed.apiKey || parsed.api_key || ""
    ).trim();
    const voiceId = String(
      parsed.Adam_vioce_id || parsed.adam_voice_id || parsed.voiceId || parsed.voice_id || "QAmlwgbPtjxpk7u98Qs9"
    ).trim();

    if (!apiKey) return null;
    return { apiKey, voiceId };
  } catch (_err) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("sk_")) {
      return {
        apiKey: trimmed,
        voiceId: "QAmlwgbPtjxpk7u98Qs9",
      };
    }
    return null;
  }
}

function isAuthorizedInternalConfigRequest(request) {
  const reqHeader = request.headers.get("X-Gomution-Auth-Request");
  if (reqHeader !== "gomution-auth-v1") {
    return false;
  }

  const origin = request.headers.get("Origin") || "";
  const referer = request.headers.get("Referer") || "";
  const reqUrl = new URL(request.url);
  const expectedOrigin = reqUrl.origin;

  const originMatches = !origin || origin === expectedOrigin;
  const refererMatches = !referer || referer.startsWith(expectedOrigin);
  return originMatches && refererMatches;
}

function getActiveAiProvider(env, payload = {}) {
  // Active for now: Groq. Reserved hook for future Genius HGMA rollout.
  const requested = String(payload.provider || "").trim().toLowerCase();
  if (requested === "genius_hgma" && env.GENIUS_HGMA_API_KEY) {
    return "genius_hgma";
  }
  return "groq";
}

export async function onRequestGet(context) {
  // Block direct browser visits without the internal app header
  if (!isAuthorizedInternalConfigRequest(context.request)) {
    return new Response(null, {
      status: 204,
      headers: BLANK_HEADERS,
    });
  }

  const rawFirebase = context.env.FIREBASE_Config || context.env.FIREBASE_CONFIG;
  const hasGroqKey = Boolean(
    typeof context.env.GROQ_API_KEY === "string" && context.env.GROQ_API_KEY.trim()
  );
  const elevenCfg = getElevenLabsConfig(context.env);
  const hasElevenKey = Boolean(elevenCfg && elevenCfg.apiKey);

  if (!rawFirebase || typeof rawFirebase !== "string") {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "FIREBASE_Config environment variable is not set.",
        provider: "groq",
        groqConfigured: hasGroqKey,
        elevenLabsConfigured: hasElevenKey,
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }

  let parsedConfig = null;
  try {
    parsedConfig = parseLooseConfig(rawFirebase);
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Could not parse FIREBASE_Config into JSON.",
        details: err.message,
        provider: "groq",
        groqConfigured: hasGroqKey,
        elevenLabsConfigured: hasElevenKey,
      }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  if (parsedConfig.evenlab_apikey && !parsedConfig.projectId && !parsedConfig.authDomain) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "FIREBASE_Config contains ElevenLabs keys instead of Firebase web config.",
        provider: "groq",
        groqConfigured: hasGroqKey,
        elevenLabsConfigured: hasElevenKey,
      }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  // Only return public Firebase client config + capability flags (never raw secret keys)
  return new Response(
    JSON.stringify({
      ok: true,
      provider: "groq",
      firebaseConfig: parsedConfig,
      groqConfigured: hasGroqKey,
      elevenLabsConfigured: hasElevenKey,
    }),
    { status: 200, headers: JSON_HEADERS }
  );
}

export async function onRequestPost(context) {
  let payload = {};
  try {
    payload = await context.request.json();
  } catch (_err) {
    return new Response(
      JSON.stringify({ ok: false, error: "Invalid JSON request body." }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const action = payload.action || (Array.isArray(payload.messages) ? "chat" : "tts");

  // --- 1. ElevenLabs TTS (server-side only) ---
  if (action === "tts") {
    const elevenCfg = getElevenLabsConfig(context.env);
    if (!elevenCfg || !elevenCfg.apiKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "GOMUTION_ElevenLab_Vioce_Config is missing or invalid in Cloudflare.",
        }),
        { status: 500, headers: JSON_HEADERS }
      );
    }

    const text = String(payload.text || "").trim().slice(0, 500);
    if (!text) {
      return new Response(
        JSON.stringify({ ok: false, error: "text is required for TTS." }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    const voiceId = String(payload.voiceId || elevenCfg.voiceId).trim();
    const modelId = String(payload.modelId || "eleven_turbo_v2_5").trim();
    const stability = Number.isFinite(Number(payload.stability)) ? Number(payload.stability) : 0.5;
    const similarityBoost = Number.isFinite(Number(payload.similarityBoost))
      ? Number(payload.similarityBoost)
      : 0.75;

    try {
      const ttsRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "xi-api-key": elevenCfg.apiKey,
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: {
              stability,
              similarity_boost: similarityBoost,
            },
          }),
        }
      );

      if (!ttsRes.ok) {
        const errText = await ttsRes.text().catch(() => "");
        return new Response(
          JSON.stringify({ ok: false, error: errText || `ElevenLabs HTTP ${ttsRes.status}` }),
          { status: ttsRes.status, headers: JSON_HEADERS }
        );
      }

      return new Response(ttsRes.body, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "no-store",
        },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: "ElevenLabs request failed.", details: err.message }),
        { status: 502, headers: JSON_HEADERS }
      );
    }
  }

  // --- 2. AI Chat (Groq active; Genius HGMA deferred) ---
  const provider = getActiveAiProvider(context.env, payload);
  if (provider !== "groq") {
    return new Response(
      JSON.stringify({ ok: false, error: "Genius HGMA routing is not enabled in this release." }),
      { status: 503, headers: JSON_HEADERS }
    );
  }

  const groqApiKey =
    typeof context.env.GROQ_API_KEY === "string" ? context.env.GROQ_API_KEY.trim() : "";

  if (!groqApiKey) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "GROQ_API_KEY environment variable is not set in Cloudflare.",
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }

  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  if (!messages.length) {
    return new Response(
      JSON.stringify({ ok: false, error: "messages array is required." }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const model =
    typeof payload.model === "string" && payload.model.trim()
      ? payload.model.trim()
      : "llama-3.3-70b-versatile";
  const temperature =
    typeof payload.temperature === "number" && Number.isFinite(payload.temperature)
      ? payload.temperature
      : 0.7;

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: 2048,
      }),
    });

    const groqData = await groqRes.json().catch(() => ({}));
    return new Response(JSON.stringify(groqData), {
      status: groqRes.status,
      headers: JSON_HEADERS,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: "Failed to reach Groq API.", details: err.message }),
      { status: 502, headers: JSON_HEADERS }
    );
  }
}
