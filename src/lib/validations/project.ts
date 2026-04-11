import { z } from "zod"

export const projectSchema = z.object({
  contractId: z.string().min(1, "契約は必須です"),
  clientId: z.string().min(1, "クライアントは必須です"),
  name: z.string().min(1, "プロジェクト名は必須です").max(100),
  code: z.string().max(50).optional().nullable(),
  estimatedHours: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(["ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"]).default("ACTIVE"),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
})

export type ProjectInput = z.infer<typeof projectSchema>
