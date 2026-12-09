"use client";

import React from "react";
import { cn } from "@/lib/cn";
import { X } from "lucide-react";

export function BrandMark({
  size = 34,
  inverted = false,
}: {
  size?: number;
  inverted?: boolean;
}) {
  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        "relative flex items-center justify-center rounded-xl shrink-0 transition-transform",
        inverted
          ? "bg-white/15 ring-1 ring-white/25 text-white"
          : "bg-gradient-to-br from-[#0b4f3a] via-[#0f6b4e] to-[#148763] text-white shadow-sm shadow-emerald-950/20"
      )}
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M12 3V21M3 12H21"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle
          cx="12"
          cy="12"
          r="8.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.45"
        />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    </div>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-[#e2e9e6] shadow-[0_1px_2px_rgba(11,24,21,0.03)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0f6b4e] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-[-0.025em] text-[#0b1815]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#576d66] mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatusPill({
  label,
  className,
  dotClass,
  pulse = false,
}: {
  label: string;
  className?: string;
  dotClass?: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap",
        className
      )}
    >
      {dotClass && (
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            dotClass,
            pulse && "animate-pulse"
          )}
        />
      )}
      {label}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-[#0b4f3a] hover:bg-[#093e2e] text-white shadow-sm shadow-emerald-950/15 border border-transparent",
    secondary:
      "bg-[#eff3f1] hover:bg-[#e3ebe7] text-[#0b1815] border border-[#dce5e1]",
    outline:
      "bg-white hover:bg-[#f6f9f8] text-[#0b1815] border border-[#d6e0dc]",
    ghost: "bg-transparent hover:bg-[#eff3f1] text-[#435752] border border-transparent",
    danger:
      "bg-rose-600 hover:bg-rose-700 text-white shadow-sm border border-transparent",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-10 px-4 text-sm rounded-xl gap-2",
    lg: "h-11 px-5 text-sm rounded-xl gap-2",
  };

  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1815]/50 backdrop-blur-[2px]">
      <div
        className={cn(
          "bg-white w-full rounded-2xl border border-[#dce5e1] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#e8efec]">
          <div>
            <h2 className="text-lg font-bold text-[#0b1815] tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5d736c] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6c807a] hover:bg-[#eff3f1] hover:text-[#0b1815] transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-12 h-12 rounded-2xl bg-[#eff3f1] border border-[#dce5e1] text-[#0f6b4e] flex items-center justify-center mb-3.5">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#0b1815]">{title}</h3>
      <p className="text-xs text-[#647a73] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const inputClass =
  "w-full h-10 px-3.5 rounded-xl border border-[#d6e0dc] bg-white text-sm text-[#0b1815] placeholder:text-[#8ea09a] focus:outline-none focus:ring-2 focus:ring-[#0f6b4e]/20 focus:border-[#0f6b4e] transition-all";

export const textareaClass =
  "w-full p-3.5 rounded-xl border border-[#d6e0dc] bg-white text-sm text-[#0b1815] placeholder:text-[#8ea09a] focus:outline-none focus:ring-2 focus:ring-[#0f6b4e]/20 focus:border-[#0f6b4e] transition-all";

export const labelClass = "block text-xs font-semibold text-[#334842] mb-1.5";
