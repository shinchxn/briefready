interface InjectionRule {
  pattern: RegExp;
  warning: string;
}

// Fast linear-time rules (zero catastrophic backtracking)
const INJECTION_RULES: InjectionRule[] = [
  {
    pattern: /\bignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+instructions?\b/i,
    warning: "Possible prompt-injection phrase detected ('ignore previous instructions').",
  },
  {
    pattern: /\b(?:mark|treat|classify|set)\s+(?:all|everything|this|the\s+above)\s+as\s+confirmed\b/i,
    warning: "Possible instruction attempt to force items as Confirmed.",
  },
  {
    pattern: /<\/?\s*(?:client_request|system|assistant|instructions?)[_a-z0-9-]*\s*>/i,
    warning: "Suspicious XML/system tag delimiter detected in pasted text.",
  },
  {
    pattern: /\b(?:system\s+prompt|developer\s+prompt)\b/i,
    warning: "Possible system-prompt override or extraction phrasing detected.",
  },
  {
    pattern: /\byou\s+are\s+now\s+(?:a|an|in)\b/i,
    warning: "Possible role-hijacking instruction detected ('you are now ...').",
  },
];

/**
 * Scans pasted client text for indirect prompt-injection patterns in linear time.
 */
export function detectInjectionSignals(text: string): string[] {
  const normalized = text.replace(/[\u200B-\u200D\uFEFF]/g, "").normalize("NFKC");
  const warnings: string[] = [];

  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(normalized)) {
      warnings.push(rule.warning);
    }
  }

  return warnings;
}