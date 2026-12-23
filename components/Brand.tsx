/** The doorway: a hospital you are being shown into. */
export function Mark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3.8 29V16a12.2 12.2 0 0 1 24.4 0v13"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="square"
      />
      <path d="M11.4 29v-7.6a4.6 4.6 0 0 1 9.2 0V29" stroke="currentColor" strokeWidth="3.6" strokeLinecap="square" />
      <circle cx="16" cy="12" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Mark className="size-[25px]" />
      {/* Anek sits high on its line; the nudge centres it on the doorway. */}
      <span className="translate-y-[2px] text-[22px] leading-none font-[780] tracking-[-0.03em] max-[349px]:sr-only">
        Hospitality
      </span>
    </span>
  );
}
