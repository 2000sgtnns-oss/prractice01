import { z } from "zod"

export const contractSchema = z.object({
  clientId: z.string().min(1, "クライアントは必須です"),
  name: z.string().min(1, "契約名は必須です").max(100),
  billingType: z.enum(["HOURLY", "MONTHLY_FIXED", "FIXED_PLUS_EXTRA"]),
  hourlyRate: z.coerce.number().min(0).optional().nullable(),
  monthlyFixedAmount: z.coerce.number().min(0).optional().nullable(),
  baseHours: z.coerce.number().min(0).optional().nullable(),
  extraHourlyRate: z.coerce.number().min(0).optional().nullable(),
  estimatedHours: z.coerce.number().min(0).optional().nullable(),
  appropriateMonthlyHours: z.coerce.number().min(0).optional().nullable(),
  billingDay: z.coerce.number().min(1).max(31).optional().nullable(),
  paymentTermsDays: z.coerce.number().min(0).optional().nullable(),
  taxRate: z.coerce.number().min(0).max(1).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
})

export type ContractInput = z.infer<typeof contractSchema>
