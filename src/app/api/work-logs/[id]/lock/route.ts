import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

// POST /api/work-logs/:id/lock - ログをロック
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "work-logs:lock")) return forbiddenResponse()

  const { id } = await params
  const log = await prisma.workLog.findUnique({ where: { id } })
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (log.isLocked) return NextResponse.json({ error: "既にロック済みです" }, { status: 409 })

  const updated = await prisma.workLog.update({
    where: { id },
    data: {
      isLocked: true,
      lockedAt: new Date(),
      lockedById: session.user.id,
      status: "LOCKED",
    },
  })

  return NextResponse.json(updated)
}

// DELETE /api/work-logs/:id/lock - ロック解除
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "work-logs:unlock")) return forbiddenResponse()

  const { id } = await params
  const log = await prisma.workLog.findUnique({ where: { id } })
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const updated = await prisma.workLog.update({
    where: { id },
    data: {
      isLocked: false,
      unlockedAt: new Date(),
      unlockedById: session.user.id,
      invoiceId: null,
      status: "DONE",
    },
  })

  return NextResponse.json(updated)
}
