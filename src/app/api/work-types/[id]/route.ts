import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

const schema = z.object({ name: z.string().min(1).max(50) })

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "masters:write")) return forbiddenResponse()

  const { id } = await params
  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const type = await prisma.workType.update({ where: { id }, data: parsed.data })
  return NextResponse.json(type)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "masters:write")) return forbiddenResponse()

  const { id } = await params
  await prisma.workType.delete({ where: { id } })
  return NextResponse.json({ message: "削除しました" })
}
