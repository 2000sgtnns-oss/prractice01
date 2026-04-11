import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { contractSchema } from "@/lib/validations/contract"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const clientId = searchParams.get("clientId")

  const contracts = await prisma.contract.findMany({
    where: clientId ? { clientId } : undefined,
    include: {
      client: { select: { id: true, name: true } },
      _count: { select: { projects: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(contracts)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "contracts:write")) return forbiddenResponse()

  const body = await req.json()
  const parsed = contractSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { startDate, endDate, ...rest } = parsed.data
  const contract = await prisma.contract.create({
    data: {
      ...rest,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
    include: { client: { select: { id: true, name: true } } },
  })

  return NextResponse.json(contract, { status: 201 })
}
