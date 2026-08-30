import { STATUS_LABELS, type ConsultationStatus } from "@/lib/schemas";

const STATUS_STYLES: Record<ConsultationStatus, string> = {
  NEW: "bg-yellow/25 text-ink",
  MATCHED: "bg-green-pale text-green-dark",
  SENT: "bg-green text-white",
  MEETING: "bg-ink text-bg",
  CLOSED: "bg-line text-sub",
};

export function StatusBadge({ status }: { status: ConsultationStatus }) {
  return (
    <span className={`chip ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
