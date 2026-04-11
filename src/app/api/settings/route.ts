import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

const settingsSchema = z.object({
  companyName: z.string().min(1).max(100),
  logoUrl: z.string().url().optional().nullable().or(z.literal("")),
  address: z.string().max(300).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  website: z.string().url().optional().nullable().or(z.literal("")),
  invoicePrefix: z.string().max(10).default("INV"),
  taxRate: z.coerce.number().min(0).max(1),
  paymentTermsDays: z.coerce.number().min(0),
  invoiceNotes: z.string().max(2000).optional().nullable(),
})

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  let settings = await prisma.teamSettings.findFirst()
  if (!settings) {
    settings = await prisma.teamSettings.create({ data: { id: "default", companyName: "My Company" } })
  }

  return NextResponse.json(settings)
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "settings:write")) return forbiddenResponse()

  const body = await req.json()
  const parsed = settingsSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const settings = await prisma.teamSettings.upsert({
    where: { id: "default" },
    create: { id: "default", ...parsed.data },
    update: parsed.data,
  })

  return NextResponse.json(settings)
}
