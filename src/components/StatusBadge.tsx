import {
  APPLICATION_STATUS_LABELS,
  CONSULTATION_STATUS_LABELS,
  type ApplicationStatus,
  type ConsultationStatus,
} from "@/lib/schemas";

const CONSULTATION_STYLES: Record<ConsultationStatus, string> = {
  NEW: "bg-yellow/25 text-ink",
  MATCHED: "bg-green-pale text-green-dark",
  APPLIED: "bg-green text-white",
  ACCEPTED: "bg-ink text-bg",
  MET: "bg-ink text-bg",
  CLOSED: "bg-line text-sub",
};

export function StatusBadge({ status }: { status: ConsultationStatus }) {
  return (
    <span className={`chip ${CONSULTATION_STYLES[status]}`}>
      {CONSULTATION_STATUS_LABELS[status]}
    </span>
  );
}

const APPLICATION_STYLES: Record<ApplicationStatus, string> = {
  PENDING: "bg-yellow/25 text-ink",
  ACCEPTED: "bg-green text-white",
  DECLINED: "bg-line text-sub",
  MET: "bg-ink text-bg",
};

export function ApplicationBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`chip ${APPLICATION_STYLES[status]}`}>
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}
