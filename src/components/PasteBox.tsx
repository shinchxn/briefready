"use client";

export type SampleKey = "bakery" | "org" | "brand";
export type PrivacyMode = "Quick AI" | "Privacy Mask" | "Offline";

interface PasteBoxProps {
  message: string;
  onMessageChange: (value: string) => void;
  activeSample: SampleKey | null;
  onSelectSample: (sample: SampleKey) => void;
  privacyMode: PrivacyMode;
  onPrivacyModeChange: (mode: PrivacyMode) => void;
  onReviewScope: () => void;
}

const SAMPLE_BUTTONS: { key: SampleKey; label: string }[] = [
  { key: "bakery", label: "Bakery website" },
  { key: "org", label: "Org portal" },
  { key: "brand", label: "Brand refresh" },
];

const PRIVACY_MODES: { mode: PrivacyMode; hint: string }[] = [
  { mode: "Quick AI", hint: "Direct AI extraction" },
  { mode: "Privacy Mask", hint: "Redacts emails, phones & names first" },
  { mode: "Offline", hint: "100% local, zero network calls" },
];

export default function PasteBox({
  message,
  onMessageChange,
  activeSample,
  onSelectSample,
  privacyMode,
  onPrivacyModeChange,
  onReviewScope,
}: PasteBoxProps) {
  const isEmpty = message.trim().length === 0;

  return (
    <section
      aria-labelledby="paste-heading"
      className="mx-auto w-full max-w-3xl"
    >
      <div className="mb-6">
        <h1
          id="paste-heading"
          className="text-2xl font-semibold tracking-tight text-[#252923]"
        >
          Paste a client message to check scope
        </h1>
        <p className="mt-1.5 text-sm text-[#686B63]">
          Turn messy emails, WhatsApp threads, or Slack notes into a
          source-grounded brief before you quote.
        </p>
      </div>

      <div className="rounded-xl border border-[#E7E5DE] bg-[#FFFFFF] p-5 sm:p-6">
        {/* Sample selector */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-[#686B63]">
            Samples:
          </span>
          {SAMPLE_BUTTONS.map((sample) => {
            const isActive = activeSample === sample.key;
            return (
              <button
                key={sample.key}
                type="button"
                onClick={() => onSelectSample(sample.key)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E] focus-visible:ring-offset-2 ${
                  isActive
                    ? "border-[#34796E] bg-[#E5F0EC] text-[#1F5A4B]"
                    : "border-[#E7E5DE] bg-[#F0EEE7] text-[#252923] hover:border-[#686B63]"
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>

        {/* Paste textarea */}
        <label htmlFor="client-message-input" className="sr-only">
          Client message
        </label>
        <textarea
          id="client-message-input"
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          rows={9}
          placeholder="Paste the client's email, chat message, or project notes here..."
          className="w-full resize-y rounded-lg border border-[#686B63] bg-[#FFFFFF] p-3.5 font-mono text-sm leading-relaxed text-[#252923] placeholder:text-[#686B63] focus:border-[#34796E] focus:outline-none focus:ring-2 focus:ring-[#34796E]/25"
        />

        {/* Controls row: Privacy mode + Review scope */}
        <div className="mt-4 flex flex-col gap-4 border-t border-[#E7E5DE] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <fieldset>
            <legend className="sr-only">Privacy mode</legend>
            <div
              role="radiogroup"
              aria-label="Privacy mode"
              className="inline-flex flex-wrap rounded-lg border border-[#E7E5DE] bg-[#F0EEE7] p-1"
            >
              {PRIVACY_MODES.map(({ mode, hint }) => {
                const selected = privacyMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={hint}
                    onClick={() => onPrivacyModeChange(mode)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E] ${
                      selected
                        ? "bg-[#FFFFFF] text-[#252923] shadow-xs"
                        : "text-[#686B63] hover:text-[#252923]"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="button"
            disabled={isEmpty}
            onClick={onReviewScope}
            className="inline-flex items-center justify-center rounded-lg bg-[#34796E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#28675E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Review scope
          </button>
        </div>
      </div>
    </section>
  );
}
