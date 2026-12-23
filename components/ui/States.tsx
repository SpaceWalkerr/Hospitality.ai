"use client";

import { Button } from "./Button";
import { Stamp } from "./Marks";

/**
 * Empty and error states. Both always offer a way forward: a screen that
 * only says "nothing here" is a dead end for someone already under stress.
 */

export function EmptyState({
  title,
  body,
  action,
  compact = false,
  as: Tag = "h3",
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  compact?: boolean;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <div className={compact ? "py-1" : "border-[1.5px] border-dashed border-rule-2 px-6 py-10 sm:px-10"}>
      <Tag className={compact ? "text-xl" : "text-2xl"}>{title}</Tag>
      {body && <p className="mt-2 max-w-md text-base text-ink-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something didn’t go through",
  message,
  onRetry,
  secondary,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  secondary?: React.ReactNode;
}) {
  return (
    <div role="alert" className="border-[1.5px] border-stop p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <h2 className="text-2xl">{title}</h2>
        <Stamp tone="stop" className="text-xs">
          Not processed
        </Stamp>
      </div>
      <p className="mt-3 max-w-xl text-base text-ink-2">{message}</p>
      {(onRetry || secondary) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
          {secondary}
        </div>
      )}
    </div>
  );
}

/**
 * The figures arrived and the writing about them did not. Says which part can
 * still be relied on, so nobody discards a good answer over a dropped signal.
 */
export function Interrupted({
  message,
  kept,
  onRetry,
}: {
  message: string;
  kept: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="mt-6 max-w-[62ch] border-[1.5px] border-stop p-5">
      <p className="text-base font-bold text-stop">{message}</p>
      <p className="mt-1 text-base text-ink-2">{kept}</p>
      <div className="mt-4">
        <Button variant="line" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
