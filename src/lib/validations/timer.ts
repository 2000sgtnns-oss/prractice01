import { z } from "zod"

export const timerStartSchema = z.object({
  clientId: z.string().optional().nullable(),
  contractId: z.string().optional().nullable(),
  projectId: z.string().optional().nullable(),
  workTypeId: z.string().optional().nullable(),
  taskName: z.string().max(200).optional().nullable(),
  memo: z.string().max(2000).optional().nullable(),
})

export type TimerStartInput = z.infer<typeof timerStartSchema>
