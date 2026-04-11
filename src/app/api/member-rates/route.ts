import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { memberRateSchema } from "@/lib/validations/user"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const userId = searchParams.get("userId")

  // 管理者のみ全件。それ以外は自分の分のみ
  if (!hasPermission(session.user.role, "rates:read-all") && userId !== session.user.id) {
    return forbiddenResponse()
  }

  const rates = await prisma.memberRate.findMany({
    where: userId ? { userId } : undefined,
    include: {
      user: { select: { id: true, name: true, email: true } },
      client: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { validFrom: "desc" },
  })

  return NextResponse.json(rates)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "rates:write")) return forbiddenResponse()

  const body = await req.json()
  const parsed = memberRateSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { validFrom, validTo, ...rest } = parsed.data
  const rate = await prisma.memberRate.create({
    data: {
      ...rest,
      validFrom: validFrom ? new Date(validFrom) : new Date(),
      validTo: validTo ? new Date(validTo) : null,
    },
    include: {
      user: { select: { id: true, name: true } },
      client: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json(rate, { status: 201 })
}
