import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { contractSchema } from "@/lib/validations/contract"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  const contract = await prisma.contract.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true } },
      projects: { orderBy: { createdAt: "desc" } },
    },
  })

  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(contract)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "contracts:write")) return forbiddenResponse()

  const { id } = await params
  const body = await req.json()
  const parsed = contractSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { startDate, endDate, ...rest } = parsed.data
  const contract = await prisma.contract.update({
    where: { id },
    data: {
      ...rest,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  })

  return NextResponse.json(contract)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "contracts:delete")) return forbiddenResponse()

  const { id } = await params
  await prisma.contract.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ message: "無効化しました" })
}
