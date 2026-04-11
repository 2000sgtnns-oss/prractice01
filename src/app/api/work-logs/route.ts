import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { workLogSchema, workLogFilterSchema } from "@/lib/validations/work-log"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"
import { resolveRate } from "@/lib/rate-resolver"

// GET /api/work-logs - 一覧取得
export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const filter = workLogFilterSchema.parse(Object.fromEntries(searchParams))

  const isTeam = hasPermission(session.user.role, "work-logs:read-all")

  const where: Record<string, unknown> = {}

  // 権限によるスコープ制限
  if (!isTeam) {
    where.userId = session.user.id
  } else if (filter.userId) {
    where.userId = filter.userId
  }

  if (filter.clientId) where.clientId = filter.clientId
  if (filter.contractId) where.contractId = filter.contractId
  if (filter.projectId) where.projectId = filter.projectId
  if (filter.workTypeId) where.workTypeId = filter.workTypeId
  if (filter.status) where.status = filter.status
  if (filter.priority) where.priority = filter.priority
  if (filter.isBillable !== undefined) where.isBillable = filter.isBillable === "true"
  if (filter.isLocked !== undefined) where.isLocked = filter.isLocked === "true"

  if (filter.startedFrom || filter.startedTo) {
    where.startedAt = {
      ...(filter.startedFrom ? { gte: new Date(filter.startedFrom) } : {}),
      ...(filter.startedTo ? { lte: new Date(filter.startedTo) } : {}),
    }
  }

  const [total, logs] = await Promise.all([
    prisma.workLog.count({ where }),
    prisma.workLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, image: true } },
        client: { select: { id: true, name: true } },
        contract: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        workType: { select: { id: true, name: true } },
        nonBillableReason: { select: { id: true, name: true } },
        tags: { select: { id: true, name: true, color: true } },
      },
      orderBy: { [filter.sort]: filter.order },
      skip: (filter.page - 1) * filter.perPage,
      take: filter.perPage,
    }),
  ])

  return NextResponse.json({ data: logs, total, page: filter.page, perPage: filter.perPage })
}

// POST /api/work-logs - 手動ログ作成
export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const body = await req.json()
  const parsed = workLogSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  // 他人のログを作成できるのは管理者/マネージャーのみ
  if (parsed.data.userId !== session.user.id && !hasPermission(session.user.role, "work-logs:edit-all")) {
    return forbiddenResponse("他のメンバーのログを作成する権限がありません")
  }

  const { tagIds, startedAt, endedAt, ...rest } = parsed.data
  const start = new Date(startedAt)
  const end = new Date(endedAt)
  const durationMinutes = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 60000))

  // 単価解決（未指定の場合はデフォルト適用）
  const rates = rest.costRate === 0 && rest.billingRate === 0
    ? await resolveRate(rest.userId, rest.projectId, rest.clientId)
    : { costRate: rest.costRate, billingRate: rest.billingRate }

  const workLog = await prisma.workLog.create({
    data: {
      ...rest,
      costRate: rates.costRate,
      billingRate: rates.billingRate,
      startedAt: start,
      endedAt: end,
      durationMinutes,
      tags: tagIds.length > 0 ? { connect: tagIds.map((id) => ({ id })) } : undefined,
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

  return NextResponse.json(workLog, { status: 201 })
}
