import type { DataProvenance } from "@/types/munshi";

const CONFIG: Record<
  DataProvenance,
  { label: string; className: string }
> = {
  sample_demo: {
    label: "Sample / Demo Data",
    className: "border-[#D6C7A9] bg-[#F7F1E3] text-[#6B4E1B]",
  },
  user_entered: {
    label: "User Entered",
    className: "border-[#B8D4C2] bg-[#EAF5EE] text-[#1E7A46]",
  },
  simulated: {
    label: "Simulated Action",
    className: "border-[#B9CAE2] bg-[#EDF3FA] text-[#0F2C59]",
  },
  verified_external: {
    label: "Verified External Source",
    className: "border-[#1E7A46] bg-[#1E7A46] text-white",
  },
};

export function ProvenanceBadge({
  provenance,
}: {
  provenance: DataProvenance;
}) {
  const item = CONFIG[provenance];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${item.className}`}
    >
      {item.label}
    </span>
  );
}
