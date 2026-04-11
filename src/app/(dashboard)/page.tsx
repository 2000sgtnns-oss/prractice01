import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, minutesToHHMM, calcRevenue } from "@/lib/utils"
import { startOfMonth, endOfMonth } from "date-fns"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const isTeam = session.user.role === "ADMIN" || session.user.role === "MANAGER"

  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  const where = {
    startedAt: { gte: monthStart, lte: monthEnd },
    ...(isTeam ? {} : { userId: session.user.id }),
  }

  const [logs, activeProjects, totalUsers] = await Promise.all([
    prisma.workLog.findMany({
      where,
      select: {
        durationMinutes: true,
        isBillable: true,
        billingRate: true,
        costRate: true,
        transportationCost: true,
        outsourcingCost: true,
        user: { select: { name: true } },
        project: { select: { name: true } },
      },
    }),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    isTeam ? prisma.user.count({ where: { isActive: true } }) : 1,
  ])

  const totalMinutes = logs.reduce((s, l) => s + l.durationMinutes, 0)
  const billableMinutes = logs.filter((l) => l.isBillable).reduce((s, l) => s + l.durationMinutes, 0)
  const billableRatio = totalMinutes > 0 ? Math.round((billableMinutes / totalMinutes) * 100) : 0
  const totalRevenue = logs.filter((l) => l.isBillable).reduce((s, l) => s + calcRevenue(l.durationMinutes, Number(l.billingRate)), 0)

  const recentLogs = await prisma.workLog.findMany({
    where: isTeam ? {} : { userId: session.user.id },
    include: {
      user: { select: { name: true } },
      project: { select: { name: true } },
      workType: { select: { name: true } },
    },
    orderBy: { startedAt: "desc" },
    take: 8,
  })

  const kpis = [
    { label: "今月の総工数", value: minutesToHHMM(totalMinutes), sub: "時間:分" },
    { label: "請求可時間", value: minutesToHHMM(billableMinutes), sub: `稼働率 ${billableRatio}%` },
    { label: "売上換算（今月）", value: formatCurrency(totalRevenue), sub: "請求可分のみ" },
    { label: "稼働プロジェクト", value: `${activeProjects}件`, sub: "進行中" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          {isTeam ? "チームダッシュボード" : "マイダッシュボード"}
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          {now.toLocaleDateString("ja-JP", { year: "numeric", month: "long" })}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-6">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{kpi.label}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{kpi.value}</p>
              <p className="text-xs text-gray-400 mt-1">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Logs */}
      <Card>
        <CardHeader>
          <CardTitle>最近の作業ログ</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-2.5 text-left">日時</th>
                {isTeam && <th className="px-4 py-2.5 text-left">担当者</th>}
                <th className="px-4 py-2.5 text-left">タスク名</th>
                <th className="px-4 py-2.5 text-left">プロジェクト</th>
                <th className="px-4 py-2.5 text-right">時間</th>
                <th className="px-4 py-2.5 text-center">請求</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(log.startedAt).toLocaleDateString("ja-JP", { month: "2-digit", day: "2-digit" })}
                  </td>
                  {isTeam && <td className="px-4 py-2.5 text-gray-700 text-xs">{log.user.name}</td>}
                  <td className="px-4 py-2.5 font-medium text-gray-900 max-w-48 truncate">{log.taskName}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{log.project?.name ?? "-"}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-gray-700">{minutesToHHMM(log.durationMinutes)}</td>
                  <td className="px-4 py-2.5 text-center">
                    <Badge variant={log.isBillable ? "success" : "secondary"}>
                      {log.isBillable ? "可" : "不可"}
                    </Badge>
                  </td>
                </tr>
              ))}
              {recentLogs.length === 0 && (
                <tr>
                  <td colSpan={isTeam ? 6 : 5} className="px-4 py-8 text-center text-gray-400">
                    まだ作業ログがありません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
