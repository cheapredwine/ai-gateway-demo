import { describe, it, expect } from "vitest";
import { MODELS } from "../scripts/lib/traffic-utils";
import { renderHtml } from "./ui";

// Workers AI models that answered HTTP 410 (deprecated) or 400 (no such
// model) on Dec 19, 2026. Choosing one in the demo fails, so none may be
// offered in the model picker or used by the traffic scripts.
const RETIRED = [
  "@cf/meta/llama-3.2-1b-instruct",
  "@cf/meta/llama-3.1-8b-instruct-fp8",
  "@cf/meta/llama-3.1-8b-instruct",
  "@cf/mistral/mistral-small-3.1-24b-instruct",
  "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
  "@cf/google/gemma-7b-it-lora",
  "@cf/qwen/qwen3-30b-a3b-fp8",
  "@cf/qwen/qwq-32b",
  "@cf/moonshotai/kimi-k2.6",
  "@cf/moonshotai/kimi-k2.7-code",
  "@cf/nvidia/nemotron-3-120b-a12b",
];

describe("retired Workers AI models", () => {
  const html = renderHtml({ gatewayName: "g", isGateway: true, accessLogoutUrl: "" });
  const pickerValues = [...html.matchAll(/<option value="(@cf\/[^"]+)"/g)].map((m) => m[1]);
  const placeholders = [...html.matchAll(/placeholder="(@cf\/[^"]+)"/g)].map((m) => m[1]);

  it("the picker still offers models", () => {
    expect(pickerValues.length).toBeGreaterThan(5);
  });

  it.each(RETIRED)("%s is not offered in the picker or as a placeholder", (model) => {
    expect(pickerValues).not.toContain(model);
    expect(placeholders).not.toContain(model);
  });

  it.each(RETIRED)("%s is not used by the traffic scripts", (model) => {
    expect(MODELS).not.toContain(model);
  });
});
