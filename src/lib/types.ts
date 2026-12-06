export interface BriefItem {
  id: string;
  text: string;
  quote: string;
  reason?: string;
}

export interface BriefResult {
  mode: "quick_ai" | "masked_ai" | "offline";
  projectType: "website" | "app" | "design" | "copy";
  confirmed: BriefItem[];
  unclear: BriefItem[];
  excluded: BriefItem[];
  missing: string[];
  quarantined: BriefItem[];
  questions: string[];
}