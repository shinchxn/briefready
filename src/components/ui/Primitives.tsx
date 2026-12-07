"use client";

import React from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
}

export function Button({
  variant = "primary",
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const base =
    "inline-flex h-[40px] items-center justify-center rounded-[10px] px-[16px] text-[14px] font-medium leading-[22px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34796e]";

  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary: disabled
      ? "bg-[#34796e] text-white opacity-45 cursor-not-allowed"
      : "bg-[#34796e] text-white hover:bg-[#28675e] cursor-pointer",
    secondary: disabled
      ? "bg-white border border-[#cfcdc3] text-[#252923] opacity-45 cursor-not-allowed"
      : "bg-white border border-[#cfcdc3] text-[#252923] hover:bg-[#f7f6f2] cursor-pointer",
    ghost: disabled
      ? "text-[#252923] opacity-45 cursor-not-allowed"
      : "text-[#252923] hover:bg-[#f0eee7] cursor-pointer",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export interface SegmentItem<T extends string> {
  value: T;
  label: string;
}

export function SegmentGroup<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
}: {
  items: SegmentItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-[4px] rounded-[12px] bg-[#f0eee7] p-[4px] ${
        fullWidth ? "w-full" : ""
      }`}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={`inline-flex items-center justify-center rounded-[8px] px-[16px] py-[8px] text-[14px] font-medium leading-[22px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34796e] ${
              fullWidth ? "flex-1" : ""
            } ${
              selected
                ? "bg-white border border-[#e7e5de] text-[#252923]"
                : "text-[#686b63] hover:text-[#252923]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export type ChipTone =
  | "confirmed"
  | "unclear"
  | "excluded"
  | "neutral"
  | "brand";

export function StatusChip({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: ChipTone;
  icon?: React.ReactNode;
}) {
  const toneClasses: Record<ChipTone, string> = {
    confirmed: "bg-[#dcece5] text-[#1f5a4b]",
    unclear: "bg-[#f7ebd1] text-[#7a5416]",
    excluded: "bg-[#f4e1df] text-[#8a3a33]",
    neutral: "bg-[#e9eae7] text-[#4f524b]",
    brand: "bg-[#e5f0ec] text-[#34796e]",
  };

  return (
    <span
      className={`inline-flex items-center gap-[6px] rounded-[6px] px-[8px] py-[3px] text-[12px] font-medium leading-[16px] whitespace-nowrap ${toneClasses[tone]}`}
    >
      {icon}
      {label}
    </span>
  );
}

export function Toast({
  message,
  actionLabel,
  onAction,
}: {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-[10px] bg-[#252923] px-4 py-3 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(37,41,35,0.18)]"
    >
      <span>{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-[6px] bg-white/15 px-2.5 py-1 text-[12px] font-semibold text-[#dcece5] hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
