"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { usePageTurn } from "../PageTurn";
import { ArrowRight } from "./Icons";

/**
 * Buttons.
 *
 *   press   a solid block of carbon blue, for the thing to do here
 *   line    ruled like a form box, for the alternative
 *   text    underlined, for the minor
 *   danger  the red stamp pad, for what cannot be taken back
 *
 * `tear` is only for moving on to the next screen: the arrow becomes a
 * counterfoil that starts to come away when you reach for it.
 */

export type ButtonVariant = "press" | "line" | "text" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  press: "bg-press text-press-fg disabled:opacity-45",
  line: "border-[1.5px] border-ink bg-transparent text-ink hover:bg-sunk disabled:opacity-45",
  text: "text-ink underline decoration-rule-2 hover:decoration-ink disabled:opacity-45",
  danger: "bg-stop text-paper disabled:opacity-45",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "min-h-10 px-4 text-sm pointer-coarse:min-h-11",
  md: "min-h-12 px-5 text-base",
  lg: "min-h-14 px-6 text-lg",
};

const TEAR_MAIN: Record<ButtonSize, string> = {
  sm: "min-h-10 pr-3.5 pl-4 text-sm pointer-coarse:min-h-11",
  md: "min-h-12 pr-4 pl-5 text-base",
  lg: "min-h-14 pr-5 pl-6 text-lg",
};
const TEAR_STUB: Record<ButtonSize, string> = { sm: "w-10", md: "w-12", lg: "w-14" };

export function buttonClass(variant: ButtonVariant = "press", size: ButtonSize = "md", className = "") {
  return `btn ${VARIANT[variant]} ${SIZE[size]} ${className}`;
}

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Draw as a tear-off strip with an arrow. For moving to the next screen. */
  tear?: boolean;
  className?: string;
  children: React.ReactNode;
};

function Strip({
  size,
  loading,
  children,
}: {
  size: ButtonSize;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <span className={`tear-main ${TEAR_MAIN[size]}`}>{children}</span>
      <span className={`tear-stub ${TEAR_STUB[size]}`} aria-hidden="true">
        {loading ? <Spinner className="size-[1.1em]" /> : <ArrowRight className="size-[1.15em]" />}
      </span>
    </>
  );
}

export const Button = forwardRef<
  HTMLButtonElement,
  Common & React.ButtonHTMLAttributes<HTMLButtonElement>
>(function Button(
  {
    variant = "press",
    size = "md",
    loading = false,
    tear = false,
    className = "",
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={
        tear
          ? `btn tear disabled:opacity-45 ${loading ? "!opacity-100" : ""} ${className}`
          : buttonClass(variant, size, className)
      }
      {...rest}
    >
      {tear ? (
        <Strip size={size} loading={loading}>
          {children}
        </Strip>
      ) : (
        <>
          {loading && <Spinner />}
          {children}
        </>
      )}
    </button>
  );
});

export function ButtonLink({
  href,
  variant = "press",
  size = "md",
  tear = false,
  className = "",
  children,
  onClick,
  ...rest
}: Omit<Common, "loading"> & { href: string } & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "href"
  >) {
  const turn = usePageTurn();
  return (
    <Link
      href={href}
      className={tear ? `btn tear ${className}` : buttonClass(variant, size, className)}
      onClick={(e) => {
        onClick?.(e);
        // Leave new-tab and modified clicks to the browser.
        if (!tear || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        turn(href);
      }}
      {...rest}
    >
      {tear ? <Strip size={size}>{children}</Strip> : children}
    </Link>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`${className} animate-spin [animation-duration:700ms]`} fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
