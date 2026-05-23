/**
 * TokenDance OpenAI-compatible Chat Completions (fixed model: deepseek-v3.2)
 */

export const TOKEN_DANCE_BASE_URL = "https://tokendance.space/gateway/v1";
export const TOKEN_DANCE_MODEL = "deepseek-v3.2";

export interface ChatCompletionOptions {
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: "json_object" };
  /** Request timeout in ms (default 60s) */
  timeoutMs?: number;
}

export async function chatCompletion(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  options: ChatCompletionOptions = {}
): Promise<string | null> {
  const {
    temperature = 0.2,
    max_tokens = 2000,
    response_format,
    timeoutMs = 60_000,
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const body: Record<string, unknown> = {
      model: TOKEN_DANCE_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature,
      max_tokens,
    };
    if (response_format) {
      body.response_format = response_format;
    }

    const res = await fetch(`${TOKEN_DANCE_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      console.error("TokenDance error:", res.status, await res.text());
      return null;
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    return typeof content === "string" ? content : null;
  } catch (err) {
    console.error("TokenDance request failed:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
