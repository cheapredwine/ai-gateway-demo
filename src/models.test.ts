import { readdirSync, readFileSync } from "node:fs";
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

// Every source file outside the tests, in both trees at any depth: the
// Worker, its API helpers, the UI and the traffic scripts. A retired id must
// not appear in any of them, however it is quoted.
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
const CALLERS = ["src", "scripts"]
  .flatMap(walk)
  .filter((f) => /\.(ts|js|sh|mjs|cjs)$/.test(f) && !f.endsWith(".test.ts"));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentions = (text: string, model: string) =>
  new RegExp(`${escape(model)}(?![A-Za-z0-9.-])`).test(text);

describe("retired Workers AI models", () => {
  const html = renderHtml({ gatewayName: "g", isGateway: true, accessLogoutUrl: "" });
  // Comments removed from the whole page first, so neither a commented-out
  // option or group nor a commented "</select>" can change what is checked.
  const select =
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .match(/<select id="model"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? "";
  const pickerValues = [...select.matchAll(/<option value="(@cf\/[^"]+)"/g)].map((m) => m[1]);
  const groups = [...select.matchAll(/<optgroup\b[^>]*>([\s\S]*?)<\/optgroup>/g)];
  const groupOpens = select.match(/<optgroup\b/g) ?? [];

  it("the picker still offers models", () => {
    expect(pickerValues.length).toBeGreaterThan(5);
  });

  it("every option group is closed and has at least one option", () => {
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.length).toBe(groupOpens.length);
    for (const [open, body] of groups) {
      expect(body, open.slice(0, 40)).toMatch(/<option\b/);
    }
  });

  it("exactly one option is selected, and it is the live default", () => {
    const selected = [...select.matchAll(/<option\b[^>]*\bselected\b[^>]*>/g)].map((m) => m[0]);
    expect(selected).toEqual(['<option value="@cf/meta/llama-3.2-3b-instruct" selected>']);
  });

  it.each(RETIRED)("%s is not offered in the picker", (model) => {
    expect(pickerValues).not.toContain(model);
  });

  it.each(RETIRED)("%s is not in the traffic MODELS list", (model) => {
    expect(MODELS).not.toContain(model);
  });

  it("the caller scan covers the Worker, the UI and every traffic script", () => {
    for (const f of [
      "src/index.ts",
      "src/api/cloudflare.ts",
      "src/ui.ts",
      "scripts/lib/traffic-utils.ts",
      "scripts/traffic.sh",
      "scripts/multi-agent-traffic.sh",
      "scripts/traffic-snippet.js",
    ]) {
      expect(CALLERS).toContain(f);
    }
  });

  it.each(CALLERS)("%s names no retired model", (file) => {
    const text = readFileSync(file, "utf8");
    for (const model of RETIRED) {
      expect(mentions(text, model), model).toBe(false);
    }
  });

  it("the scan matches any quoting but not a longer id", () => {
    expect(mentions("x = '@cf/qwen/qwq-32b';", "@cf/qwen/qwq-32b")).toBe(true);
    expect(mentions("@cf/meta/llama-3.1-8b-instruct-fp8", "@cf/meta/llama-3.1-8b-instruct")).toBe(
      false,
    );
  });
});
