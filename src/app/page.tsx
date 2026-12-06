"use client";

import { useState } from "react";
import PasteBox, {
  type PrivacyMode,
  type SampleKey,
} from "../components/PasteBox";
import BriefView, { type BriefData } from "../components/BriefView";

interface SampleEntry {
  message: string;
  brief: BriefData;
}

const SAMPLES: Record<SampleKey, SampleEntry> = {
  bakery: {
    message: `Hi! We're opening Hearth & Crumb Bakery next month and need a clean, mobile-friendly website.
Customers should be able to browse our daily pastry menu, check store hours & location, and send custom cake inquiries via a contact form.
We already have our logo and brand photos ready. No online ordering or payments right now—we'll handle pickup in store.
Thinking maybe 4-5 pages? Would love to launch before the 15th if possible. Let us know rough pricing when you can!`,
    brief: {
      projectTitle: "Hearth & Crumb Bakery — Website Scope Brief",
      confirmed: [
        {
          id: "c1",
          title: "Mobile-friendly bakery website",
          detail: "Responsive site for Hearth & Crumb Bakery.",
          evidence: "need a clean, mobile-friendly website",
        },
        {
          id: "c2",
          title: "Daily pastry menu, store hours & location",
          detail: "Informational pages showcasing menu items and shop details.",
          evidence: "browse our daily pastry menu, check store hours & location",
        },
        {
          id: "c3",
          title: "Custom cake inquiry form",
          detail: "Contact form for custom cake requests.",
          evidence: "send custom cake inquiries via a contact form",
        },
        {
          id: "c4",
          title: "Client-supplied logo and brand photos",
          detail: "Visual assets are already prepared by the client.",
          evidence: "already have our logo and brand photos ready",
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "Exact page count",
          detail: "Client estimated 'maybe 4-5 pages' — final page list needs sign-off.",
          evidence: "Thinking maybe 4-5 pages?",
        },
        {
          id: "o2",
          title: "Target launch date",
          detail: "Client mentioned 'before the 15th if possible' — confirm month and hard deadline.",
          evidence: "launch before the 15th if possible",
        },
        {
          id: "o3",
          title: "Budget range",
          detail: "No budget ceiling provided; client asked for rough pricing.",
          evidence: "Let us know rough pricing when you can!",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Online ordering & checkout",
          detail: "Explicitly deferred; pickup will be handled in store.",
          evidence: "No online ordering or payments right now",
        },
      ],
      noEvidence: [
        {
          id: "n1",
          title: "POS / inventory sync",
          detail: "Not mentioned in the client message; assumed out of scope.",
        },
        {
          id: "n2",
          title: "Ongoing SEO retainers",
          detail: "No source evidence for recurring marketing work.",
        },
      ],
      clientQuestions: `Hi there! Thanks for reaching out about the Hearth & Crumb Bakery website. Before I put together a firm quote, could you confirm three quick details?

1. Launch date: Which month's 15th are you targeting, and is that a hard opening-day deadline?
2. Page count: Should we plan for 4 core pages (Home, Menu, Custom Cakes, Visit/Contact), or do you need an About/Story page as well?
3. Budget: Do you have a target budget range in mind so I can tailor the scope?

Once you confirm these, I'll send over a clear quote and timeline!`,
    },
  },
  org: {
    message: `Hey team, we need a member portal for Northside Community Org (~300 members).
Members need to log in, view upcoming events, and download PDF newsletters.
Admins should be able to post new event announcements.
We don't need a mobile app—just web. Budget is tight, hoping to launch in Q2.`,
    brief: {
      projectTitle: "Northside Community Org — Member Portal Brief",
      confirmed: [
        {
          id: "c1",
          title: "Web-based member portal",
          detail: "Login-gated portal for ~300 community members.",
          evidence: "member portal for Northside Community Org (~300 members)",
        },
        {
          id: "c2",
          title: "Events listing & PDF newsletter downloads",
          detail: "Members can view events and download newsletters.",
          evidence: "view upcoming events, and download PDF newsletters",
        },
        {
          id: "c3",
          title: "Admin event announcement posting",
          detail: "Basic admin capability to publish new events.",
          evidence: "Admins should be able to post new event announcements.",
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "Target Q2 launch date",
          detail: "Confirm exact target month and whether member migration is included.",
          evidence: "hoping to launch in Q2",
        },
        {
          id: "o2",
          title: "Budget range",
          detail: "Client noted 'Budget is tight' without a specific figure.",
          evidence: "Budget is tight",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Native mobile app",
          detail: "Explicitly excluded; web-only delivery.",
          evidence: "We don't need a mobile app—just web.",
        },
      ],
      noEvidence: [
        {
          id: "n1",
          title: "Member dues / Stripe billing",
          detail: "No mention of paid memberships or payment processing.",
        },
      ],
      clientQuestions: `Thanks for sharing the details for the Northside Community Org portal! Before quoting, could you confirm:

1. Target launch date within Q2?
2. Approximate budget range you're working within?
3. Should member accounts be pre-imported from a CSV, or will members self-register?`,
    },
  },
  brand: {
    message: `Hello! We're refreshing our consulting firm's brand (Apex Advisory).
Looking for a new logo, color palette, typography guidelines, and a 1-page marketing site.
We do NOT need pitch deck templates or print stationery right now.
Aiming to wrap up in about 3 weeks if that's realistic.`,
    brief: {
      projectTitle: "Apex Advisory — Brand Refresh Brief",
      confirmed: [
        {
          id: "c1",
          title: "Visual identity refresh",
          detail: "New logo, color palette, and typography guidelines.",
          evidence: "new logo, color palette, typography guidelines",
        },
        {
          id: "c2",
          title: "1-page marketing site",
          detail: "Single-page web presence reflecting the refreshed brand.",
          evidence: "a 1-page marketing site",
        },
      ],
      openDecisions: [
        {
          id: "o1",
          title: "3-week timeline feasibility",
          detail: "Confirm feedback turnaround times to hit the ~3-week target.",
          evidence: "wrap up in about 3 weeks if that's realistic",
        },
        {
          id: "o2",
          title: "Budget & copywriting",
          detail: "Confirm budget and whether site copy is already written.",
        },
      ],
      excluded: [
        {
          id: "e1",
          title: "Pitch deck templates & print stationery",
          detail: "Explicitly out of scope for this phase.",
          evidence: "do NOT need pitch deck templates or print stationery right now",
        },
      ],
      noEvidence: [
        {
          id: "n1",
          title: "Multi-page blog / CMS",
          detail: "Not mentioned; scope is a single-page marketing site.",
        },
      ],
      clientQuestions: `Hi! Excited to help with the Apex Advisory brand refresh. Before I send the proposal, could you confirm:

1. Is final copy for the 1-page site ready, or should we include copywriting?
2. Are decision-makers available for 48-hour feedback cycles to meet the 3-week target?
3. What is your target budget range for the identity + 1-page site?`,
    },
  },
};

export default function Home() {
  const [activeSample, setActiveSample] = useState<SampleKey | null>("bakery");
  const [message, setMessage] = useState<string>(SAMPLES.bakery.message);
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>("Privacy Mask");
  const [view, setView] = useState<"paste" | "brief">("paste");

  const handleSelectSample = (sample: SampleKey) => {
    setActiveSample(sample);
    setMessage(SAMPLES[sample].message);
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
    if (activeSample && value !== SAMPLES[activeSample].message) {
      setActiveSample(null);
    }
  };

  const activeBrief: BriefData =
    activeSample !== null ? SAMPLES[activeSample].brief : SAMPLES.bakery.brief;

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#252923]">
      <header className="border-b border-[#E7E5DE] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#34796E]"
            />
            <span className="text-base font-semibold tracking-tight text-[#252923]">
              BriefReady
            </span>
          </div>
          <span className="text-xs text-[#686B63]">
            Zero-login scope confirmation
          </span>
        </div>
      </header>

      <main className="px-4 py-8 sm:px-6 sm:py-10">
        {view === "paste" ? (
          <PasteBox
            message={message}
            onMessageChange={handleMessageChange}
            activeSample={activeSample}
            onSelectSample={handleSelectSample}
            privacyMode={privacyMode}
            onPrivacyModeChange={setPrivacyMode}
            onReviewScope={() => setView("brief")}
          />
        ) : (
          <BriefView
            brief={activeBrief}
            originalMessage={message}
            privacyMode={privacyMode}
            onBack={() => setView("paste")}
          />
        )}
      </main>
    </div>
  );
}
