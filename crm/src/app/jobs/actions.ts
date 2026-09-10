"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import type { JobStatus } from "@/generated/prisma/client";

const STATUSES = ["UNSCHEDULED", "SCHEDULED", "EN_ROUTE", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELED"] as const;

export async function setJobStatus(formData: FormData) {
  const jobId = String(formData.get("jobId") ?? "");
  const status = String(formData.get("status") ?? "") as JobStatus;
  if (!jobId || !STATUSES.includes(status)) return;

  const now = new Date();
  const timestamps: Partial<{ enRouteAt: Date; startedAt: Date; completedAt: Date }> = {};
  if (status === "EN_ROUTE") timestamps.enRouteAt = now;
  if (status === "IN_PROGRESS") timestamps.startedAt = now;
  if (status === "COMPLETED") timestamps.completedAt = now;

  const job = await db.job.update({ where: { id: jobId }, data: { status, ...timestamps } });
  await db.activity.create({
    data: { type: "STATUS_CHANGE", body: `Job #${job.number} marked ${status.toLowerCase().replace("_", " ")}.`, jobId, customerId: job.customerId },
  });

  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/jobs");
  revalidatePath("/schedule");
  revalidatePath("/");
}

const jobSchema = z.object({
  customerId: z.string().min(1, "Pick a customer"),
  locationId: z.string().min(1, "Pick a service location"),
  type: z.enum(["SERVICE_CALL", "MAINTENANCE", "INSTALL", "ESTIMATE_VISIT", "WARRANTY", "CALLBACK", "EMERGENCY"]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "EMERGENCY"]),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional().transform((v) => v || null),
  scheduledStart: z.string().optional().transform((v) => (v ? new Date(v) : null)),
  durationHours: z.coerce.number().min(0.5).max(12).default(2),
  techIds: z.array(z.string()).default([]),
});

export type JobFormState = { error?: string; fieldErrors?: Record<string, string[]> };

export async function createJob(_prev: JobFormState, formData: FormData): Promise<JobFormState> {
  const raw = { ...Object.fromEntries(formData), techIds: formData.getAll("techIds").map(String) };
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { techIds, durationHours, scheduledStart, ...data } = parsed.data;

  const location = await db.serviceLocation.findFirst({ where: { id: data.locationId, customerId: data.customerId } });
  if (!location) return { error: "That location does not belong to the selected customer." };

  const job = await db.job.create({
    data: {
      ...data,
      status: scheduledStart ? "SCHEDULED" : "UNSCHEDULED",
      scheduledStart,
      scheduledEnd: scheduledStart ? new Date(scheduledStart.getTime() + durationHours * 3_600_000) : null,
      assignments: { create: techIds.map((userId, i) => ({ userId, isLead: i === 0 })) },
      activities: { create: { type: "SYSTEM", body: "Job created.", customerId: data.customerId } },
    },
  });

  revalidatePath("/jobs");
  revalidatePath("/schedule");
  redirect(`/jobs/${job.id}`);
}
