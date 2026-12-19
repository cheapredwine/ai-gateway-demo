import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { MODELS } from "../scripts/lib/traffic-utils";
import { renderHtml } from "./ui";

// Workers AI models that answered HTTP 410 (deprecated) or 400 (no such
// model) on Dec 19, 2026. Choosing one in the demo fails, so none may be
// offered in the model picker or used by any traffic script.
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

// Every file outside the tests that sends a model id to Workers AI.
const CALLERS = [
  "scripts/lib/traffic-utils.ts",
  "scripts/traffic.sh",
  "scripts/multi-agent-traffic.sh",
  "scripts/traffic-snippet.js",
  "src/ui.ts",
];

describe("retired Workers AI models", () => {
  const html = renderHtml({ gatewayName: "g", isGateway: true, accessLogoutUrl: "" });
  const select = html.match(/<select id="model"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? "";
  const pickerValues = [...select.matchAll(/<option value="(@cf\/[^"]+)"/g)].map((m) => m[1]);
  const groups = [...select.matchAll(/<optgroup label="([^"]+)">([\s\S]*?)<\/optgroup>/g)];

  it("the picker still offers models", () => {
    expect(pickerValues.length).toBeGreaterThan(5);
  });

  it("every option group has at least one option", () => {
    expect(groups.length).toBeGreaterThan(0);
    for (const [, label, body] of groups) {
      expect(body, label).toMatch(/<option /);
    }
  });

  it("the default model is a live one and still selected", () => {
    expect(select).toContain('<option value="@cf/meta/llama-3.2-3b-instruct" selected>');
  });

  it.each(RETIRED)("%s is not offered in the picker", (model) => {
    expect(pickerValues).not.toContain(model);
  });

  it.each(RETIRED)("%s is not in the traffic MODELS list", (model) => {
    expect(MODELS).not.toContain(model);
  });

  it.each(CALLERS)("%s names no retired model", (file) => {
    const text = readFileSync(file, "utf8");
    for (const model of RETIRED) {
      expect(text, model).not.toContain(`"${model}"`);
    }
  });
});
