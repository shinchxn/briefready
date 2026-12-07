import { describe, it } from "node:test";
import assert from "node:assert/strict";
import DOMPurify from "isomorphic-dompurify";
import { maskText, unmaskResult } from "../../src/lib/privacy";
import { detectInjectionSignals } from "../../src/lib/privacy/injectionDetector";
import nextConfig from "../../next.config";

describe("XSS & ReDoS Security Checks", () => {
  it("CSP headers block inline scripts and external connect-src", async () => {
    assert.ok(nextConfig.headers, "nextConfig.headers must be defined");
    const rules = await nextConfig.headers();
    const csp =
      rules[0].headers.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
    assert.ok(csp.includes("script-src 'self'"));
    assert.ok(csp.includes("connect-src 'self'"));
    assert.ok(csp.includes("object-src 'none'"));
  });

  it("isomorphic-dompurify strips executable scripts and event handlers", () => {
    const dirtySamples = [
      "<script>alert(1)</script><p>Safe brief</p>",
      '<a href="javascript:alert(1)">click</a>',
      "<img src=x onerror=alert(1)>",
    ];
    for (const dirty of dirtySamples) {
      const clean = DOMPurify.sanitize(dirty);
      assert.equal(clean.toLowerCase().includes("<script"), false);
      assert.equal(clean.toLowerCase().includes("javascript:"), false);
      assert.equal(clean.toLowerCase().includes("onerror"), false);
    }
  });

  it("XSS payloads in client text do not break maskText or unmaskResult", () => {
    const xssInputs = [
      "<script>alert(1)</script> Build site for Apollo Oncology",
      "[click](javascript:alert(1)) for Dr. Kumar",
      "<img src=x onerror=alert(1)> budget $5,000",
    ];
    for (const raw of xssInputs) {
      const masked = maskText(raw);
      const restored = unmaskResult({ text: masked.maskedText }, masked.replacements);
      assert.equal(typeof restored.text, "string");
      assert.equal(masked.maskedText.includes("Apollo Oncology"), false);
    }
  });

  it("10,000-char pathological input finishes in < 50 ms (no ReDoS)", () => {
    const pathological = `${"!!!!....----((((1234567890)))) ".repeat(300)}Apollo Oncology`;
    assert.ok(pathological.length >= 9000);

    const t0 = performance.now();
    const masked = maskText(pathological);
    const signals = detectInjectionSignals(pathological);
    const elapsedMs = performance.now() - t0;

    assert.ok(Array.isArray(signals));
    assert.equal(masked.maskedText.includes("Apollo Oncology"), false);
    assert.ok(elapsedMs < 50, `Expected < 50 ms, took ${elapsedMs.toFixed(1)} ms`);
  });
});