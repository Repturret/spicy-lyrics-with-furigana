import Anthropic from "@anthropic-ai/sdk";
import type { LlmConfig } from "../settings.ts";

export type Prompt = { system: string; user: string };

async function anthropic(config: LlmConfig, prompt: Prompt): Promise<string> {
  // The key is the user's own, entered into their own player.
  const client = new Anthropic({ apiKey: config.apiKey, dangerouslyAllowBrowser: true });
  const message = await client.messages
    .stream({
      model: config.model,
      max_tokens: 64000,
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
    })
    .finalMessage();
  if (message.stop_reason === "refusal") throw new Error("anthropic: the model declined the request");
  // A thinking block can come first, so the answer is the text blocks, not the first one.
  return message.content.map((block) => (block.type === "text" ? block.text : "")).join("");
}

async function gemini(config: LlmConfig, prompt: Prompt): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": config.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.system }] },
        contents: [{ role: "user", parts: [{ text: prompt.user }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
      }),
    }
  );
  if (!response.ok) throw new Error(`gemini ${response.status}: ${await response.text()}`);
  const json = await response.json();
  return (json?.candidates?.[0]?.content?.parts ?? []).map((part: any) => part.text ?? "").join("");
}

async function openai(config: LlmConfig, prompt: Prompt): Promise<string> {
  const request = (temperature?: number) =>
    fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        temperature,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
      }),
    });
  let response = await request(0.3);
  if (response.status === 400) {
    // Some models only take their own default temperature.
    const error = await response.text();
    if (!error.includes("temperature")) throw new Error(`openai 400: ${error}`);
    response = await request();
  }
  if (!response.ok) throw new Error(`openai ${response.status}: ${await response.text()}`);
  const json = await response.json();
  return json?.choices?.[0]?.message?.content ?? "";
}

export function callProvider(config: LlmConfig, prompt: Prompt): Promise<string> {
  if (config.provider === "anthropic") return anthropic(config, prompt);
  if (config.provider === "gemini") return gemini(config, prompt);
  return openai(config, prompt);
}
