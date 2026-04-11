import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { memberRateSchema } from "@/lib/validations/user"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "rates:write")) return forbiddenResponse()

  const { id } = await params
  const body = await req.json()
  const parsed = memberRateSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { validFrom, validTo, ...rest } = parsed.data
  const rate = await prisma.memberRate.update({
    where: { id },
    data: {
      ...rest,
      validFrom: validFrom ? new Date(validFrom) : undefined,
      validTo: validTo ? new Date(validTo) : null,
    },
  })

  return NextResponse.json(rate)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "rates:write")) return forbiddenResponse()

  const { id } = await params
  await prisma.memberRate.delete({ where: { id } })
  return NextResponse.json({ message: "削除しました" })
}
