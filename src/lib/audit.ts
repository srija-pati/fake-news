import { appApi } from "@/lib/local-client";

export type AuditAction =
  | "analysis_run"
  | "report_downloaded"
  | "report_shared"
  | "report_deleted"
  | "feedback_submitted"
  | "feedback_status_changed"
  | "dataset_created"
  | "dataset_deleted"
  | "dataset_sample_added"
  | "dataset_sample_deleted";

export async function logAudit(
  action: AuditAction,
  opts: { targetType?: string; targetId?: string; metadata?: Record<string, unknown> } = {},
) {
  try {
    const { data } = await appApi.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return;
    await appApi.from("audit_logs").insert({
      user_id: uid,
      action,
      target_type: opts.targetType ?? null,
      target_id: opts.targetId ?? null,
      metadata: (opts.metadata ?? {}) as never,
    });
  } catch {
    // audit failures must never break UX
  }
}
