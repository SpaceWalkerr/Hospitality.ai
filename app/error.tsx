"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { ButtonLink, ErrorState } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { update } = useStore();

  useEffect(() => {
    console.error(error);
  }, [error]);

  // The usual culprit is an answer saved in the tab that this screen can't
  // draw, so redrawing it as it is would only fail again. Answers can be
  // fetched afresh; the policy and the reader's choices stay.
  const retry = () => {
    update({ matches: [], comparison: "", guidance: {} });
    reset();
  };

  return (
    <AppShell sheet="white">
      <div className="wrap flex-1 py-16 lg:py-24">
        <div className="max-w-2xl">
          <ErrorState
            title="This screen hit a problem"
            message="Something went wrong while drawing this page. Your policy and choices are still saved in this tab, and trying again usually works."
            onRetry={retry}
            secondary={
              <ButtonLink href="/" variant="line">
                Go to the start
              </ButtonLink>
            }
          />
        </div>
      </div>
    </AppShell>
  );
}
