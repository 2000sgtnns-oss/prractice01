import { z } from "zod"

export const workLogSchema = z
  .object({
    userId: z.string().min(1, "担当者は必須です"),
    clientId: z.string().nullable().optional(),
    contractId: z.string().nullable().optional(),
    projectId: z.string().nullable().optional(),
    workTypeId: z.string().nullable().optional(),
    taskName: z.string().min(1, "タスク名は必須です").max(200),
    memo: z.string().max(2000).optional().nullable(),
    startedAt: z.string().min(1, "開始日時は必須です"),
    endedAt: z.string().min(1, "終了日時は必須です"),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
    status: z.enum(["DRAFT", "IN_PROGRESS", "DONE", "LOCKED"]).default("DONE"),
    isBillable: z.boolean().default(true),
    nonBillableReasonId: z.string().nullable().optional(),
    costRate: z.coerce.number().min(0).default(0),
    billingRate: z.coerce.number().min(0).default(0),
    transportationCost: z.coerce.number().min(0).default(0),
    outsourcingCost: z.coerce.number().min(0).default(0),
    tagIds: z.array(z.string()).default([]),
  })
  .refine(
    (data) => new Date(data.startedAt) < new Date(data.endedAt),
    { message: "終了日時は開始日時より後にしてください", path: ["endedAt"] }
  )

export type WorkLogInput = z.infer<typeof workLogSchema>

export const workLogFilterSchema = z.object({
  userId: z.string().optional(),
  clientId: z.string().optional(),
  contractId: z.string().optional(),
  projectId: z.string().optional(),
  workTypeId: z.string().optional(),
  isBillable: z.enum(["true", "false"]).optional(),
  isLocked: z.enum(["true", "false"]).optional(),
  status: z.enum(["DRAFT", "IN_PROGRESS", "DONE", "LOCKED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  startedFrom: z.string().optional(),
  startedTo: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(200).default(50),
  sort: z.enum(["startedAt", "durationMinutes", "createdAt"]).default("startedAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
})

export type WorkLogFilter = z.infer<typeof workLogFilterSchema>
