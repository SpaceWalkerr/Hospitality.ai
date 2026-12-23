import { formatDate } from "@/lib/format";
import type { DataSource } from "@/lib/types";
import { Tag } from "./ui";

/**
 * Where a hospital's figures came from.
 *
 * The demo dataset is invented, and a hospital name with a confident rate next
 * to it reads as fact. So illustrative data says so on every bill, and real
 * data says how old it is, because empanelment and tariffs change.
 */
export function SourceLabel({ source }: { source: DataSource }) {
  if (source.kind === "illustrative") {
    return <Tag>Illustrative data</Tag>;
  }
  const from = {
    insurer_network_list: "Insurer network list",
    hospital_provided: "From the hospital",
    government_portal: "Government portal",
  }[source.kind];
  return (
    <Tag>
      {from}, checked {formatDate(source.asOf)}
    </Tag>
  );
}

/** One line above a list when any of it is illustrative. */
export function IllustrativeNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p role="note" className="max-w-[70ch] text-sm text-ink-2">
      <strong className="text-ink">These hospitals are illustrative.</strong>{" "}
      Their names, rates, beds and network status are invented for this preview.
      Don’t use them to choose a real hospital.
    </p>
  );
}
