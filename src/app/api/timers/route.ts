import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { timerStartSchema } from "@/lib/validations/timer"
import { unauthorizedResponse } from "@/lib/permissions"

// GET /api/timers - アクティブタイマー取得
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const timer = await prisma.timer.findUnique({
    where: { userId: session.user.id },
    include: {
      project: { select: { id: true, name: true } },
      workType: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json(timer)
}

// POST /api/timers - タイマー起動
export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const body = await req.json()
  const parsed = timerStartSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  // 既存タイマーチェック（UNIQUE 制約でも保証されるが明示的にチェック）
  const existing = await prisma.timer.findUnique({ where: { userId: session.user.id } })
  if (existing) {
    return NextResponse.json({ error: "既にタイマーが起動中です" }, { status: 409 })
  }

  const timer = await prisma.timer.create({
    data: {
      userId: session.user.id,
      ...parsed.data,
    },
    include: {
      project: { select: { id: true, name: true } },
      workType: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json(timer, { status: 201 })
}
