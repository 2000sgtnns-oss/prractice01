import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { unauthorizedResponse } from "@/lib/permissions"
import { resolveRate } from "@/lib/rate-resolver"

// DELETE /api/timers/:id - タイマー停止（?discard=true で破棄）
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  const { searchParams } = new URL(req.url)
  const discard = searchParams.get("discard") === "true"

  const timer = await prisma.timer.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!timer) {
    return NextResponse.json({ error: "タイマーが見つかりません" }, { status: 404 })
  }

  if (discard) {
    await prisma.timer.delete({ where: { id } })
    return NextResponse.json({ message: "タイマーを破棄しました" })
  }

  // 停止 → 作業ログ生成
  const endedAt = new Date()
  const durationMinutes = Math.max(
    1,
    Math.ceil((endedAt.getTime() - timer.startedAt.getTime()) / 60000)
  )

  // 単価解決
  const rates = await resolveRate(session.user.id, timer.projectId, timer.clientId)

  const workLog = await prisma.$transaction(async (tx) => {
    await tx.timer.delete({ where: { id } })

    return tx.workLog.create({
      data: {
        userId: session.user.id,
        clientId: timer.clientId,
        contractId: timer.contractId,
        projectId: timer.projectId,
        workTypeId: timer.workTypeId,
        taskName: timer.taskName ?? "（タイマーで記録）",
        memo: timer.memo,
        startedAt: timer.startedAt,
        endedAt,
        durationMinutes,
        costRate: rates.costRate,
        billingRate: rates.billingRate,
        source: "TIMER",
      },
      include: {
        project: { select: { id: true, name: true } },
        workType: { select: { id: true, name: true } },
        client: { select: { id: true, name: true } },
      },
    })
  })

  return NextResponse.json(workLog)
}
