const API_URL = 'https://ai-qp-generation.onrender.com/api';
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

// Direct AI call — Groq first (free + fast), then Gemini, then Render server
export async function generateWithGemini(prompt: string, type: "generate" | "answer" | "chat"): Promise<any> {
  const systemPrompt = type === "generate"
    ? "Return ONLY valid JSON. Generate exam questions from the syllabus."
    : type === "answer"
    ? "Return ONLY valid JSON. Provide exam answers as bullet points."
    : "You are a helpful AI academic assistant.";

  const isJSON = type === "generate" || type === "answer";

  // Try Groq first (free, ultra fast ~2-3s)
  if (GROQ_API_KEY) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 2048,
          response_format: isJSON ? { type: "json_object" } : undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        let result = data.choices?.[0]?.message?.content || "";
        if (isJSON) {
          let cleaned = result.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
          const first = cleaned.indexOf('{');
          const last = cleaned.lastIndexOf('}');
          if (first !== -1 && last > first) cleaned = cleaned.substring(first, last + 1);
          try { return JSON.parse(cleaned); } catch { return result; }
        }
        return result;
      }
      console.warn("Groq failed, trying Gemini...");
    } catch {
      console.warn("Groq error, trying Gemini...");
    }
  }

  // Try Gemini direct
  if (GEMINI_API_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: isJSON ? "application/json" : undefined,
          }
        }),
      });

      if (res.ok) {
        const data = await res.json();
        let result = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (isJSON) {
          let cleaned = result.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
          const first = cleaned.indexOf('{');
          const last = cleaned.lastIndexOf('}');
          if (first !== -1 && last > first) cleaned = cleaned.substring(first, last + 1);
          try { return JSON.parse(cleaned); } catch { return result; }
        }
        return result;
      }
    } catch {}
  }

  // Final fallback: Render server
  const { result } = await apiFetch('/generate-questions', {
    method: 'POST',
    body: JSON.stringify({ prompt, type })
  });
  return result;
}

// Warm up the server on app load
let serverWarmedUp = false;
export function warmUpServer() {
  if (serverWarmedUp) return;
  serverWarmedUp = true;
  fetch(`${API_URL}/health`).catch(() => {});
}

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('auth_token');
  const headers: any = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const responseText = await response.text();

    if (!response.ok) {
      let errorMessage = 'Something went wrong';
      try {
        const error = JSON.parse(responseText);
        errorMessage = error.error || errorMessage;
      } catch {
        errorMessage = responseText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    try {
      return JSON.parse(responseText);
    } catch {
      return responseText;
    }
  } catch (err: any) {
    console.error(`API Fetch Error (${endpoint}):`, err);
    throw err;
  }
}
