import { describe, expect, it } from "vitest";
import {
  applyNegationScope,
  classifyJunk,
  contextGuardAllowsConfirmation,
  MONEY_RE,
  normalizeMoney,
  reclassifyPossessionGuard,
  splitClauses,
  splitSentences,
} from "../../src/lib/rules/textRules";

describe("BriefReady deterministic textRules engine", () => {
  it("splits sentences safely across Dr. Sharma, $4.5k USD, e.g., and lowercase WhatsApp messages", () => {
    const input =
      "Hey Dr. Sharma, budget is $4.5k USD for e.g. 5 pages. integrations. payment via UPI ok?";
    const sentences = splitSentences(input);
    expect(sentences).toEqual([
      "Hey Dr. Sharma, budget is $4.5k USD for e.g. 5 pages.",
      "integrations.",
      "payment via UPI ok?",
    ]);
  });

  it("handles ConText negation, backward triggers, pseudo-negations, termination, and possession guard", () => {
    // 1. Comma-isolated negation
    const c1 = splitClauses("no animations pls, budget 25k INR");
    expect(c1).toEqual(["no animations pls", "budget 25k INR"]);
    const t1a = applyNegationScope(c1[0]);
    const t1b = applyNegationScope(c1[1]);
    expect(t1a.some((t) => t.text === "animations" && t.polarity === "negative")).toBe(true);
    expect(t1b.every((t) => t.polarity === "positive")).toBe(true);

    // 2. Backward trigger
    const t2 = applyNegationScope("blog not needed");
    expect(t2.some((t) => t.text === "blog" && t.polarity === "negative")).toBe(true);

    // 3. Pseudo-negation ("no rush")
    const t3 = applyNegationScope("no rush on logo");
    expect(t3.every((t) => t.polarity === "positive")).toBe(true);

    // 4. Possession guard ("I have no logo" -> missing-asset, NOT negative)
    const c4 = "I have no logo";
    const t4 = reclassifyPossessionGuard(c4, applyNegationScope(c4));
    expect(t4.some((t) => t.text === "logo" && t.polarity === "missing-asset")).toBe(true);
    expect(t4.some((t) => t.polarity === "negative")).toBe(false);

    // 5. Termination trigger ("No SEO needed, but sitemap.xml yes")
    const c5 = splitClauses("No SEO needed, but sitemap.xml yes");
    const t5a = applyNegationScope(c5[0]);
    const t5b = applyNegationScope(c5[1]);
    expect(t5a.some((t) => t.text === "SEO" && t.polarity === "negative")).toBe(true);
    expect(t5b.every((t) => t.polarity === "positive")).toBe(true);

    // 6. Conjunction inside negated clause ("no animations or transitions")
    const t6 = applyNegationScope("no animations or transitions");
    expect(t6.some((t) => t.text === "animations" && t.polarity === "negative")).toBe(true);
    expect(t6.some((t) => t.text === "transitions" && t.polarity === "negative")).toBe(true);
  });

  it("extracts and normalizes multi-currency amounts (INR, USD, GBP)", () => {
    const sample = "Budget options: ₹1.5L, Rs 40,000, 25k INR, $4.5k USD, £1.2k.";
    MONEY_RE.lastIndex = 0;
    const matches = Array.from(sample.matchAll(MONEY_RE))
      .map((m) => normalizeMoney(m))
      .filter((x): x is NonNullable<typeof x> => x !== null);

    expect(matches.map((m) => [m.currency, m.amountMinor])).toEqual([
      ["INR", 15_000_000],
      ["INR", 4_000_000],
      ["INR", 2_500_000],
      ["USD", 450_000],
      ["GBP", 120_000],
    ]);
  });

  it("distinguishes junk (spam/resume/meeting) from hybrid meeting+brief messages", () => {
    expect(
      classifyJunk("Curriculum vitae: 10 years of work experience and educational qualifications.")
    ).toBe("resume");
    expect(
      classifyJunk("Congratulations! You have won a bitcoin giveaway. Click here to claim your prize.")
    ).toBe("spam");
    expect(
      classifyJunk("Here is the zoom meeting calendar invite. What's your availability?")
    ).toBe("meeting");
    expect(
      classifyJunk(
        "Zoom meeting tomorrow: we need a 3-page website with a budget of $2,000 and timeline Dec 20."
      )
    ).toBe("project");
  });

  it("enforces Safe Context Guard (allows simple 1-page contact form, blocks modern/fresh/quick/pixel-perfect)", () => {
    expect(contextGuardAllowsConfirmation("simple 1-page contact form").allowed).toBe(true);
    expect(contextGuardAllowsConfirmation("modern website").allowed).toBe(false);
    expect(contextGuardAllowsConfirmation("fresh logo").allowed).toBe(false);
    expect(contextGuardAllowsConfirmation("quick turnaround").allowed).toBe(false);
    expect(contextGuardAllowsConfirmation("pixel-perfect").allowed).toBe(false);
  });

  describe("ReDoS safety (< 50 ms on 10,000-char pathological inputs)", () => {
    const cases: Array<[string, string]> = [
      ["repeated Mr. abbreviations", "Mr.".repeat(3334)],
      ["repeated digit-comma groups", "1," + "23,".repeat(3330) + "0 INR"],
      ["repeated email-like dots without @", "a.".repeat(5000)],
      ["repeated URL prefix characters", "http://".repeat(1428)],
      ["repeated negation triggers", "no ".repeat(3333) + "website"],
      ["repeated or-chains", "ios or ".repeat(1666) + "web"],
    ];

    for (const [label, payload] of cases) {
      it(`completes ${label} in < 50 ms`, () => {
        const t0 = performance.now();
        splitSentences(payload);
        splitClauses(payload);
        applyNegationScope(payload);
        MONEY_RE.lastIndex = 0;
        Array.from(payload.matchAll(MONEY_RE));
        const elapsed = performance.now() - t0;
        expect(elapsed).toBeLessThan(50);
      });
    }
  });
});
