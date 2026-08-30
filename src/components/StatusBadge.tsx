import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@/lib/schemas";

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
