import { JobStatus } from "../model/types";

const jobStatusDot: Record<string, string> = {
  open: "bg-success",
  Открыта: "bg-success",
  "На паузе": "bg-warning",
  draft: "bg-muted-foreground/50",
  closed: "bg-muted-foreground/50",
  Закрыта: "bg-muted-foreground/50",
};

const jobStatusLabel: Record<string, string> = {
  open: "Открыта",
  closed: "Закрыта",
  draft: "Черновик",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${jobStatusDot[status] ?? "bg-muted-foreground/50"}`}
      />
      {jobStatusLabel[status] ?? status}
    </span>
  );
}
