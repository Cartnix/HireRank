"use client";

import { useDemo } from "@/features/demo/DemoProvider";
import { DemoAudit } from "@/features/demo/DemoSections";
import { DecisionLog } from "./DecisionLog";

export function AuditPageClient() {
  const demo = useDemo();
  if (demo.enabled) return <DemoAudit />;
  if (!["administrator", "superuser", "hr"].includes(demo.role)) {
    return <p role="alert">Журнал действий доступен HR и администратору.</p>;
  }
  return <DecisionLog />;
}
