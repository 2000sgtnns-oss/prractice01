import { z } from "zod"

export const clientSchema = z.object({
  name: z.string().min(1, "クライアント名は必須です").max(100),
  code: z.string().max(50).optional().nullable(),
  contactName: z.string().max(100).optional().nullable(),
  contactEmail: z.string().email("メールアドレスの形式が正しくありません").optional().nullable().or(z.literal("")),
  address: z.string().max(300).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  invoiceRegistrationNumber: z.string().max(20).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  isActive: z.boolean().default(true),
})

export type ClientInput = z.infer<typeof clientSchema>
