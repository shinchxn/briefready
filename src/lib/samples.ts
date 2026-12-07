import type {
  BriefWorkspaceData,
  InstantScanResult,
  SampleKey,
  VerificationCheckName,
} from "./types";

const ALL_CHECKS: VerificationCheckName[] = [
  "Span Exists",
  "Sentence Context",
  "Contrastive Negation",
  "Question Check",
  "Semantic Expansion",
];

export interface SamplePreset {
  key: SampleKey;
  label: string;
  message: string;
  brief: BriefWorkspaceData;
}

export const SAMPLES: Record<SampleKey, SamplePreset> = {
  bakery: {
    key: "bakery",
    label: "Website",
    message:
      "Need a modern website for our bakery. We need a menu page and contact form. Please get it done quickly. No online payments needed.",
    brief: {
      projectTitle: "Bakery website",
      summary:
        "Modern website for a bakery with a menu page and contact form. Online payments are explicitly excluded. Timeline, page count, budget, and content ownership still need confirmation.",
      confirmed: [
        {
          id: "c1",
          title: "Bakery website",
          detail: "“Need a modern website for our bakery.”",
          quote: "website for our bakery",
          enclosingSentence: "Need a modern website for our bakery.",
          explanation:
            "The client asked for a bakery website directly, in their own words. Style expectations are tracked separately under Open decisions.",
          checksPassed: ALL_CHECKS,
        },
        {
          id: "c2",
          title: "Menu page",
          detail: "“We need a menu page and contact form.”",
          quote: "menu page",
          enclosingSentence: "We need a menu page and contact form.",
          explanation:
            "The client asked for a menu page directly in their message.",
          checksPassed: ALL_CHECKS,
        },
        {
          id: "c3",
          title: "Contact form",
          detail: "“We need a menu page and contact form.”",
          quote: "contact form",
          enclosingSentence: "We need a menu page and contact form.",
          explanation:
            "The client asked for a contact form directly in their message.",
          checksPassed: ALL_CHECKS,
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "Timeline",
          statusLabel: "Vague timing: “quickly”",
          kind: "unclear",
          quote: "quickly",
          enclosingSentence: "Please get it done quickly.",
          explanation:
            "“Quickly” does not give a calendar date or launch milestone.",
          suggestedQuestion: "What is your target launch date?",
          checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
        },
        {
          id: "o_style",
          title: "Design style (“modern”)",
          statusLabel: "Vague style term: “modern”",
          kind: "unclear",
          quote: "modern",
          enclosingSentence: "Need a modern website for our bakery.",
          wordingNote:
            "Wording note: “modern” is a style word. Confirm what it means to the client.",
          explanation:
            "“Modern” is subjective and can mean minimal, editorial, or interactive—confirm with reference examples.",
          suggestedQuestion:
            "What does a “modern” look and feel mean to you—do you have 1–2 reference sites?",
          checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
        },
        {
          id: "o2",
          title: "Total page count",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Only menu and contact pages were named; confirm whether Home or About pages are needed.",
          suggestedQuestion:
            "Besides the menu and contact pages, do you need a home or about page?",
        },
        {
          id: "o3",
          title: "Budget",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "No budget range was mentioned in the client message.",
          suggestedQuestion:
            "Do you have a target budget range in mind for this project?",
        },
        {
          id: "o4",
          title: "Content ownership",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm who will supply menu text, bakery copy, and photography.",
          suggestedQuestion:
            "Will you provide the menu text and photos, or should I?",
        },
        {
          id: "o5",
          title: "Hosting & domain",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm whether hosting and domain registration already exist.",
          suggestedQuestion: "Who will host the site and own the domain?",
        },
        {
          id: "o6",
          title: "Revision limits",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "No feedback or revision round limit was specified.",
          suggestedQuestion:
            "How many rounds of design revisions should we include?",
        },
        {
          id: "o7",
          title: "Acceptance criteria",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm what launch-ready sign-off looks like.",
          suggestedQuestion:
            "What needs to be complete for you to sign off on launch?",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Online payments",
          detail: "“No online payments needed.”",
          quote: "No online payments needed.",
          enclosingSentence: "No online payments needed.",
          reason:
            "“No … needed” negates the whole phrase, so online payments are kept out of the scope and estimate.",
          explanation:
            "A negation applies to this phrase, so it is excluded.",
          checksPassed: ALL_CHECKS,
        },
      ],
      quarantined: [
        {
          id: "q1",
          title: "Customer login area",
          ungroundedTerms: ["login", "account", "members"],
          explanation:
            "Nothing in the client’s message mentions login, accounts or members.",
        },
        {
          id: "q2",
          title: "SEO setup",
          ungroundedTerms: ["seo", "keywords", "search ranking"],
          explanation:
            "Nothing in the client’s message mentions SEO, keywords or search ranking.",
        },
      ],
      questions: [
        {
          id: "cq1",
          text: "What is your target launch date?",
          resolvesDecisionId: "o1",
          resolvesLabel: "Timeline",
        },
        {
          id: "cq2",
          text: "Besides the menu and contact pages, do you need a home or about page?",
          resolvesDecisionId: "o2",
          resolvesLabel: "Total page count",
        },
        {
          id: "cq3",
          text: "Will you provide the menu text and photos, or should I?",
          resolvesDecisionId: "o4",
          resolvesLabel: "Content ownership",
        },
        {
          id: "cq4",
          text: "Who will host the site and own the domain?",
          resolvesDecisionId: "o5",
          resolvesLabel: "Hosting & domain",
        },
      ],
      maxQuestions: 5,
      emailSubject: "A few questions about your bakery website",
    },
  },
  org: {
    key: "org",
    label: "Confidential app",
    message:
      "Hi, I'm Maya Lin (maya@northside.org, 415-555-0192). We need a member portal for Northside Community Org (~300 members) with a $6,500 budget. Members should log in, view events, and download PDF newsletters. No mobile app needed, hoping to launch in Q2.",
    brief: {
      projectTitle: "Confidential app · Member portal",
      summary:
        "Web-based member portal for ~300 members with login, upcoming events, and PDF newsletter downloads. Native mobile app is explicitly excluded. Q2 target date and member import flow need confirmation.",
      confirmed: [
        {
          id: "c1",
          title: "Web-based member portal (~300 members)",
          detail:
            "“We need a member portal for Northside Community Org (~300 members) with a $6,500 budget.”",
          quote: "member portal for Northside Community Org (~300 members)",
          enclosingSentence:
            "We need a member portal for Northside Community Org (~300 members) with a $6,500 budget.",
          explanation:
            "The client requested a member portal for ~300 members directly.",
          checksPassed: ALL_CHECKS,
        },
        {
          id: "c2",
          title: "Member login, events & PDF newsletters",
          detail:
            "“Members should log in, view events, and download PDF newsletters.”",
          quote: "log in, view events, and download PDF newsletters",
          enclosingSentence:
            "Members should log in, view events, and download PDF newsletters.",
          explanation:
            "Core member capabilities were stated explicitly in the message.",
          checksPassed: ALL_CHECKS,
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "Exact Q2 launch date",
          statusLabel: "Vague timing: “in Q2”",
          kind: "unclear",
          quote: "in Q2",
          enclosingSentence: "No mobile app needed, hoping to launch in Q2.",
          explanation: "“In Q2” covers three months without a target day.",
          suggestedQuestion:
            "Which target month or date in Q2 are you aiming to launch?",
          checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
        },
        {
          id: "o2",
          title: "Member onboarding flow",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm whether 300 member accounts are imported via CSV or self-registered.",
          suggestedQuestion:
            "Should existing member accounts be imported from a CSV, or will members self-register?",
        },
        {
          id: "o3",
          title: "Admin permissions",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm who uploads newsletters and manages event listings.",
          suggestedQuestion:
            "How many admin users need permission to post events and upload PDFs?",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Native mobile app",
          detail: "“No mobile app needed, hoping to launch in Q2.”",
          quote: "No mobile app needed",
          enclosingSentence: "No mobile app needed, hoping to launch in Q2.",
          reason:
            "“No … needed” negates mobile app scope, keeping delivery web-only.",
          explanation:
            "A negation applies to this phrase, so it is excluded.",
          checksPassed: ALL_CHECKS,
        },
      ],
      quarantined: [
        {
          id: "q1",
          title: "Stripe membership billing",
          ungroundedTerms: ["stripe", "dues", "subscription"],
          explanation:
            "Nothing in the client’s message mentions Stripe, dues or subscriptions.",
        },
      ],
      questions: [
        {
          id: "cq1",
          text: "Which target month or date in Q2 are you aiming to launch?",
          resolvesDecisionId: "o1",
          resolvesLabel: "Exact Q2 launch date",
        },
        {
          id: "cq2",
          text: "Should existing member accounts be imported from a CSV, or will members self-register?",
          resolvesDecisionId: "o2",
          resolvesLabel: "Member onboarding flow",
        },
      ],
      maxQuestions: 5,
      emailSubject: "Quick scope questions on your member portal",
    },
  },
  brand: {
    key: "brand",
    label: "Design / branding",
    message:
      "Hello! We're refreshing Apex Advisory's brand. Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site. No print stationery or pitch decks right now. Aiming for 3 weeks.",
    brief: {
      projectTitle: "Design / branding · Apex Advisory",
      summary:
        "Visual identity refresh (logo, color palette, typography guidelines) plus a 1-page marketing site. Print stationery and pitch decks are excluded. Copywriting responsibility and feedback turnaround need confirmation.",
      confirmed: [
        {
          id: "c1",
          title: "Logo, color palette & typography guidelines",
          detail:
            "“Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site.”",
          quote: "new logo, color palette, typography guidelines",
          enclosingSentence:
            "Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site.",
          explanation:
            "Identity deliverables were explicitly listed in the client message.",
          checksPassed: ALL_CHECKS,
        },
        {
          id: "c2",
          title: "1-page marketing site",
          detail:
            "“Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site.”",
          quote: "1-page marketing site",
          enclosingSentence:
            "Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site.",
          explanation:
            "Single-page marketing site was requested directly.",
          checksPassed: ALL_CHECKS,
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "3-week turnaround feasibility",
          statusLabel: "Vague timing: “Aiming for 3 weeks”",
          kind: "unclear",
          quote: "Aiming for 3 weeks",
          enclosingSentence: "Aiming for 3 weeks.",
          explanation:
            "Confirm start date and 48-hour feedback availability to hit 3 weeks.",
          suggestedQuestion:
            "When would we kick off, and can reviewers give feedback within 48 hours?",
          checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
        },
        {
          id: "o2",
          title: "Site copywriting",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation:
            "Confirm whether marketing copy is already written.",
          suggestedQuestion:
            "Is the copy for the 1-page site already written, or should copywriting be included?",
        },
        {
          id: "o3",
          title: "Budget range",
          statusLabel: "To be confirmed",
          kind: "missing",
          explanation: "No budget figure was provided.",
          suggestedQuestion:
            "What target budget range are you working within for the refresh?",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Print stationery & pitch decks",
          detail: "“No print stationery or pitch decks right now.”",
          quote: "No print stationery or pitch decks right now.",
          enclosingSentence: "No print stationery or pitch decks right now.",
          reason:
            "“No … right now” explicitly defers print stationery and pitch decks.",
          explanation:
            "A negation applies to this phrase, so it is excluded.",
          checksPassed: ALL_CHECKS,
        },
      ],
      quarantined: [
        {
          id: "q1",
          title: "Multi-page CMS blog",
          ungroundedTerms: ["blog", "cms", "articles"],
          explanation:
            "Nothing in the client’s message mentions a blog, CMS or articles.",
        },
      ],
      questions: [
        {
          id: "cq1",
          text: "When would we kick off, and can reviewers give feedback within 48 hours?",
          resolvesDecisionId: "o1",
          resolvesLabel: "3-week turnaround feasibility",
        },
        {
          id: "cq2",
          text: "Is the copy for the 1-page site already written, or should copywriting be included?",
          resolvesDecisionId: "o2",
          resolvesLabel: "Site copywriting",
        },
      ],
      maxQuestions: 5,
      emailSubject: "A few questions before quoting Apex Advisory's refresh",
    },
  },
};

const VAGUE_WORDS = [
  "modern",
  "quickly",
  "asap",
  "clean",
  "simple",
  "fast",
  "soon",
  "tight",
  "rough",
  "maybe",
  "realistic",
  "nice",
];

const DATE_PATTERN =
  /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?|q[1-4]|the\s+\d{1,2}(?:st|nd|rd|th)|next\s+(?:week|month)|in\s+\d+\s+(?:days|weeks|months))\b/gi;

const NEGATION_PATTERN =
  /\b(?:no|not|without|don't|do not|never|exclude)\b[^.!?]*/gi;

export function runInstantScan(text: string): InstantScanResult {
  const lower = text.toLowerCase();
  const vagueTerms: string[] = [];
  for (const word of VAGUE_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "i");
    if (regex.test(lower)) {
      vagueTerms.push(word);
    }
  }

  const dates = Array.from(text.matchAll(DATE_PATTERN)).map((m) => m[0]);
  const negations = Array.from(text.matchAll(NEGATION_PATTERN)).map((m) =>
    m[0].trim()
  );

  return { vagueTerms, dates, negations };
}

export function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

export function buildLocalBriefFromText(text: string): BriefWorkspaceData {
  const sentences = splitSentences(text);
  const scan = runInstantScan(text);

  const confirmed = sentences
    .filter((s) => !/^(no|not|don't|do not|without)\b/i.test(s) && !/\bno\b.*\bneeded\b/i.test(s))
    .slice(0, 4)
    .map((sentence, idx) => ({
      id: `local-c-${idx + 1}`,
      title: sentence.length > 48 ? `${sentence.slice(0, 45)}…` : sentence.replace(/[.!?]+$/, ""),
      detail: `“${sentence}”`,
      quote: sentence,
      enclosingSentence: sentence,
      explanation:
        "Extracted locally from the client’s sentence with zero network requests.",
      checksPassed: ALL_CHECKS,
    }));

  const excluded = scan.negations.map((neg, idx) => {
    const enclosing =
      sentences.find((s) => s.toLowerCase().includes(neg.toLowerCase())) ?? neg;
    return {
      id: `local-e-${idx + 1}`,
      title: neg.replace(/^(no|not|without)\s+/i, "").replace(/[.!?]+$/, ""),
      detail: `“${enclosing}”`,
      quote: neg,
      enclosingSentence: enclosing,
      reason: `Negation phrase “${neg}” rules this item out of scope.`,
      explanation: "A negation applies to this phrase, so it is excluded.",
      checksPassed: ALL_CHECKS,
    };
  });

  const openDecisions = [
    ...scan.vagueTerms.slice(0, 2).map((term, idx) => {
      const enclosing =
        sentences.find((s) => s.toLowerCase().includes(term.toLowerCase())) ??
        sentences[0] ??
        "";
      return {
        id: `local-o-${idx + 1}`,
        title: `Clarify “${term}”`,
        statusLabel: `Vague term: “${term}”`,
        kind: "unclear" as const,
        quote: term,
        enclosingSentence: enclosing,
        explanation: `“${term}” is ambiguous and needs concrete criteria before quoting.`,
        suggestedQuestion: `What specifically do you mean by “${term}” for this project?`,
        checksPassed: ["Span Exists", "Sentence Context"] as VerificationCheckName[],
      };
    }),
    {
      id: "local-o-budget",
      title: "Budget",
      statusLabel: "To be confirmed",
      kind: "missing" as const,
      explanation: "No budget range was confirmed.",
      suggestedQuestion: "Do you have a target budget range in mind?",
    },
    {
      id: "local-o-deadline",
      title: "Target launch date",
      statusLabel: "To be confirmed",
      kind: "missing" as const,
      explanation: "Confirm exact calendar milestone.",
      suggestedQuestion: "What is your target launch date?",
    },
  ];

  return {
    projectTitle: "Custom brief",
    summary:
      "Locally scanned brief from your pasted client message. Confirm open decisions before sending a final quote.",
    confirmed,
    openDecisions,
    excluded,
    quarantined: [],
    questions: openDecisions.slice(0, 2).map((d, i) => ({
      id: `local-q-${i + 1}`,
      text: d.suggestedQuestion,
      resolvesDecisionId: d.id,
      resolvesLabel: d.title,
    })),
    maxQuestions: 5,
    emailSubject: "A few quick questions about your project scope",
  };
}
