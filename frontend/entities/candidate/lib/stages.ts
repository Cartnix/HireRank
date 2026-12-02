/** Stage-name semantics shared by the live and test-mode pipelines. */

export type PipelineStageItem = { id: string; name: string };

export const isRejectStage = (name?: string | null) =>
  /отказ|отклон|reject/i.test(name ?? "");

export const isHireStage = (name?: string | null) =>
  /принят|нанят|hired/i.test(name ?? "");

export const isOutcomeStage = (name?: string | null) =>
  isRejectStage(name) || isHireStage(name);

export const needsInterviewDate = (name?: string | null) =>
  /интервью|собесед/i.test(name ?? "");
