import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { workLogSchema } from "@/lib/validations/work-log"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

async function getLog(id: string) {
  return prisma.workLog.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, image: true } },
      client: { select: { id: true, name: true } },
      contract: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
      workType: { select: { id: true, name: true } },
      nonBillableReason: { select: { id: true, name: true } },
      tags: { select: { id: true, name: true, color: true } },
      lockedByUser: { select: { id: true, name: true } },
    },
  })
}

// GET /api/work-logs/:id
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  const log = await getLog(id)
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // 自分以外のログは権限チェック
  if (log.userId !== session.user.id && !hasPermission(session.user.role, "work-logs:read-all")) {
    return forbiddenResponse()
  }

  return NextResponse.json(log)
}

// PUT /api/work-logs/:id
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  const log = await prisma.workLog.findUnique({ where: { id } })
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (log.isLocked) {
    return NextResponse.json({ error: "ロック済みのログは編集できません" }, { status: 403 })
  }

  // 自分のログか管理者/マネージャーか
  const canEdit = log.userId === session.user.id
    ? hasPermission(session.user.role, "work-logs:edit-own")
    : hasPermission(session.user.role, "work-logs:edit-all")

  if (!canEdit) return forbiddenResponse()

  const body = await req.json()
  const parsed = workLogSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { tagIds, startedAt, endedAt, ...rest } = parsed.data
  const start = new Date(startedAt)
  const end = new Date(endedAt)
  const durationMinutes = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 60000))

  const updated = await prisma.workLog.update({
    where: { id },
    data: {
      ...rest,
      startedAt: start,
      endedAt: end,
      durationMinutes,
      tags: {
        set: tagIds.map((tagId) => ({ id: tagId })),
      },
    },
    include: {
      user: { select: { id: true, name: true, image: true } },
      client: { select: { id: true, name: true } },
      contract: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
      workType: { select: { id: true, name: true } },
      nonBillableReason: { select: { id: true, name: true } },
      tags: { select: { id: true, name: true, color: true } },
    },
  })

  return NextResponse.json(updated)
}

// DELETE /api/work-logs/:id
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  const log = await prisma.workLog.findUnique({ where: { id } })
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (log.isLocked) {
    return NextResponse.json({ error: "ロック済みのログは削除できません" }, { status: 403 })
  }

  const canDelete = log.userId === session.user.id
    ? hasPermission(session.user.role, "work-logs:delete-own")
    : hasPermission(session.user.role, "work-logs:delete-all")

  if (!canDelete) return forbiddenResponse()

  await prisma.workLog.delete({ where: { id } })
  return NextResponse.json({ message: "削除しました" })
}
