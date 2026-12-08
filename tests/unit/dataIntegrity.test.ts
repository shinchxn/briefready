import { describe, expect, it } from "vitest";
import { verifyBrief } from "../../src/lib/verifier/verifyBrief";
import { runOffline } from "../../src/lib/offline/runOffline";
import { getActiveQuestions } from "../../src/lib/questions";
import { splitSentenceSpans, splitSentences } from "../../src/lib/sentences";
import type { ExtractedCandidate } from "../../src/lib/schemas/brief";

describe("BriefReady data-integrity guarantees", () => {
  const bakeryText =
    "We need a modern bakery website with a menu page and contact form. Please get it done quickly. No online payments needed.";

  it("links every ClientQuestion strictly by resolvesDecisionId and never by array index", () => {
    const candidate: ExtractedCandidate = {
      mode: "quick_ai",
      projectType: "website",
      confirmed: [
        {
          id: "c1",
          text: "Menu page",
          quote: "menu page",
        },
        {
          id: "c2",
          text: "Contact form",
          quote: "contact form",
        },
      ],
      addedByYou: [],
      unclear: [
        {
          id: "u1",
          text: "Style: modern",
          quote: "We need a modern bakery website",
          reason: "Vague style word",
        },
        {
          id: "u2",
          text: "Timeline: quickly",
          quote: "Please get it done quickly.",
          reason: "No calendar date",
        },
      ],
      excluded: [
        {
          id: "x1",
          text: "Online payments",
          quote: "No online payments needed.",
          reason: "Client said no",
        },
      ],
      openDecisions: [
        {
          id: "website_pages",
          label: "Page count & sitemap",
          category: "scope",
          blocksQuote: true,
          defaultQuestion: "How many pages do you need?",
          value: "To be confirmed",
          isResolved: false,
        },
        {
          id: "website_budget",
          label: "Budget range",
          category: "budget",
          blocksQuote: true,
          defaultQuestion: "What budget range should I work within?",
          value: "To be confirmed",
          isResolved: false,
        },
        {
          id: "website_content",
          label: "Content & media ownership",
          category: "dependency",
          blocksQuote: false,
          defaultQuestion: "Will you provide the text and photos?",
          value: "To be confirmed",
          isResolved: false,
        },
      ],
      unsupportedSuggestions: [],
      missing: [],
      quarantined: [],
      questions: [
        {
          id: "q1",
          text: "How many pages do you need?",
          resolvesDecisionId: "website_pages",
          resolvesLabel: "Resolves: Page count & sitemap",
        },
        {
          id: "q2",
          text: "What budget range should I work within?",
          resolvesDecisionId: "website_budget",
          resolvesLabel: "Resolves: Budget range",
        },
        {
          id: "q3",
          text: "Will you provide the text and photos?",
          resolvesDecisionId: "website_content",
          resolvesLabel: "Resolves: Content & media ownership",
        },
      ],
    };

    const brief = verifyBrief(candidate, bakeryText, "website");

    // 1) Strict decisionId linkage
    const decisionById = new Map(brief.openDecisions.map((d) => [d.id, d]));
    for (const q of brief.questions) {
      expect(q.resolvesDecisionId).toBeTruthy();
      const target = decisionById.get(q.resolvesDecisionId!);
      expect(target).toBeDefined();
      expect(q.resolvesLabel).toBe(target!.title);
    }

    const pagesQ = brief.questions.find((q) =>
      q.text.includes("How many pages")
    );
    expect(pagesQ?.resolvesDecisionId).toBe("website_pages");
    expect(pagesQ?.resolvesLabel).toBe("Page count & sitemap");

    const budgetQ = brief.questions.find((q) =>
      q.text.includes("budget range")
    );
    expect(budgetQ?.resolvesDecisionId).toBe("website_budget");
    expect(budgetQ?.resolvesLabel).toBe("Budget range");

    const contentQ = brief.questions.find((q) =>
      q.text.includes("text and photos")
    );
    expect(contentQ?.resolvesDecisionId).toBe("website_content");
    expect(contentQ?.resolvesLabel).toBe("Content & media ownership");

    // Covered decisions never appear in Not yet covered
    const coveredIds = new Set(
      brief.questions.map((q) => q.resolvesDecisionId)
    );
    const notYetCovered = brief.openDecisions.filter(
      (d) => !coveredIds.has(d.id)
    );
    expect(notYetCovered.some((d) => d.id === "website_content")).toBe(false);

    // 2) Deduplicate overlapping "modern" ambiguity findings
    const modernDecisions = brief.openDecisions.filter((d) =>
      `${d.title} ${d.quote ?? ""}`.toLowerCase().includes("modern")
    );
    expect(modernDecisions).toHaveLength(1);
    expect(modernDecisions[0].suggestedQuestion).toMatch(/example|reference/i);

    // 3) Root deliverable extracted into Client-confirmed while "modern" stays in Open decisions
    expect(
      brief.confirmed.some((c) => /bakery website/i.test(c.title))
    ).toBe(true);
  });

  it("enforces strict decisionId linkage, dedup, and root deliverable in runOffline()", () => {
    const brief = runOffline(bakeryText, "website");

    // Root deliverable extracted without "modern"
    expect(
      brief.confirmed.some(
        (c) => /bakery website/i.test(c.title) && !/modern/i.test(c.title)
      )
    ).toBe(true);

    // "modern" appears once in openDecisions with a style clarification question
    const modernDecisions = brief.openDecisions.filter((d) =>
      `${d.title} ${d.quote ?? ""}`.toLowerCase().includes("modern")
    );
    expect(modernDecisions).toHaveLength(1);
    expect(modernDecisions[0].suggestedQuestion).toMatch(/example|reference/i);

    // Strict decisionId linkage
    const decisionById = new Map(brief.openDecisions.map((d) => [d.id, d]));
    for (const q of brief.questions) {
      expect(q.resolvesDecisionId).toBeTruthy();
      const target = decisionById.get(q.resolvesDecisionId!);
      expect(target).toBeDefined();
      expect(q.resolvesLabel).toBe(target!.title);
    }
  });

  it("keeps active questions synced 1:1 across BriefTab, Questions, and Export", () => {
    const raw =
      "Hey, I'm Dr. Karthik Rao (karthik.rao@velvetclinic.in, +91 98409 44112). We need a clinic website. Can we also add SMS reminders?";
    const candidate: ExtractedCandidate = {
      mode: "quick_ai",
      projectType: "website",
      confirmed: [{ id: "c1", text: "Clinic website", quote: "clinic website" }],
      addedByYou: [],
      unclear: [
        {
          id: "u1",
          text: "SMS reminders",
          quote: "Can we also add SMS reminders?",
          reason: "Proposed as a question",
        },
      ],
      excluded: [],
      openDecisions: [
        {
          id: "website_pages",
          label: "Page count & sitemap",
          category: "scope",
          blocksQuote: true,
          defaultQuestion: "How many pages do you need?",
          value: "To be confirmed",
          isResolved: false,
        },
        {
          id: "website_budget",
          label: "Budget range",
          category: "budget",
          blocksQuote: true,
          defaultQuestion: "What budget range should I work within?",
          value: "To be confirmed",
          isResolved: false,
        },
      ],
      unsupportedSuggestions: [],
      missing: [],
      quarantined: [],
      questions: [
        {
          id: "q1",
          text: "Could you confirm whether SMS reminders should be included?",
          resolvesDecisionId: null,
          resolvesLabel: "Resolves: SMS reminders",
        },
        {
          id: "q2",
          text: "How many pages do you need?",
          resolvesDecisionId: "website_pages",
          resolvesLabel: "Resolves: Page count & sitemap",
        },
      ],
    };

    const brief = verifyBrief(candidate, raw, "website");

    // Simulate lowering maxQuestions in ClientQuestionsTab
    const cappedBrief = { ...brief, maxQuestions: 1 };
    const active = getActiveQuestions(cappedBrief);
    const coveredIds = new Set(
      active.map((q) => q.resolvesDecisionId).filter(Boolean)
    );

    expect(active).toHaveLength(1);
    expect(active[0].resolvesLabel).toBe("SMS reminders");
    expect(coveredIds.has(active[0].resolvesDecisionId!)).toBe(true);
    expect(coveredIds.has("website_pages")).toBe(false);
  });

  it("keeps honorific and abbreviation periods inside a single sentence", () => {
    const input =
      "Hey, I'm Dr. Karthik Rao (karthik.rao@velvetclinic.in, +91 98409 44112). Can we also add SMS reminders? Also check Mr. Patel, Mrs. Nair, Ms. Roy, Prof. Sen, Acme Inc., e.g. booking.";
    const sentences = splitSentences(input);
    const spans = splitSentenceSpans(input);

    expect(sentences).toEqual([
      "Hey, I'm Dr. Karthik Rao (karthik.rao@velvetclinic.in, +91 98409 44112).",
      "Can we also add SMS reminders?",
      "Also check Mr. Patel, Mrs. Nair, Ms. Roy, Prof. Sen, Acme Inc., e.g. booking.",
    ]);
    expect(spans).toHaveLength(3);
    expect(input.slice(spans[0].start, spans[0].end)).toBe(sentences[0]);
  });
});
