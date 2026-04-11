import { z } from "zod"

export const userUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  role: z.enum(["ADMIN", "MANAGER", "MEMBER"]).optional(),
  viewScope: z.enum(["SELF", "PROJECT", "ALL"]).optional(),
  isActive: z.boolean().optional(),
  defaultCostRate: z.coerce.number().min(0).optional().nullable(),
  defaultBillingRate: z.coerce.number().min(0).optional().nullable(),
})

export type UserUpdateInput = z.infer<typeof userUpdateSchema>

export const memberRateSchema = z.object({
  userId: z.string().min(1, "ユーザーは必須です"),
  clientId: z.string().optional().nullable(),
  projectId: z.string().optional().nullable(),
  costRate: z.coerce.number().min(0, "原価単価は0以上にしてください"),
  billingRate: z.coerce.number().min(0, "請求単価は0以上にしてください"),
  validFrom: z.string().optional(),
  validTo: z.string().optional().nullable(),
})

export type MemberRateInput = z.infer<typeof memberRateSchema>
