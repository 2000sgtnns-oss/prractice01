"use client"

import { useState } from "react"
import { TimerWidget } from "@/components/timer/TimerWidget"
import { Badge } from "@/components/ui/badge"
import { minutesToHHMM, formatDateTime } from "@/lib/utils"
import Link from "next/link"
import { Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Option { id: string; name: string }

interface TodayLog {
  id: string
  taskName: string
  startedAt: Date
  endedAt: Date
  durationMinutes: number
  isBillable: boolean
  source: string
  project?: { name: string } | null
  workType?: { name: string } | null
  client?: { name: string } | null
  tags?: { id: string; name: string; color: string }[]
}

interface TrackerClientProps {
  clients: Option[]
  workTypes: Option[]
  initialLogs: TodayLog[]
  userId: string
}

export function TrackerClient({ clients, workTypes, initialLogs, userId }: TrackerClientProps) {
  const [logs, setLogs] = useState<TodayLog[]>(initialLogs)

  const refreshLogs = async () => {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const res = await fetch(`/api/work-logs?userId=${userId}&startedFrom=${todayStart.toISOString()}&sort=startedAt&order=desc&perPage=50`)
    const data = await res.json()
    setLogs(data.data ?? [])
  }

  const totalMinutes = logs.reduce((s, l) => s + l.durationMinutes, 0)

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">タイマー</h2>
        <p className="text-sm text-gray-500">今日の作業時間: <span className="font-mono font-bold text-gray-700">{minutesToHHMM(totalMinutes)}</span></p>
      </div>

      <TimerWidget clients={clients} workTypes={workTypes} onLogCreated={refreshLogs} />

      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-3">今日の作業ログ</h3>
        {logs.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white rounded-xl border border-gray-200">
            今日の作業ログはまだありません
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">開始時刻</th>
                  <th className="px-4 py-2.5 text-left">タスク</th>
                  <th className="px-4 py-2.5 text-left">プロジェクト</th>
                  <th className="px-4 py-2.5 text-right">時間</th>
                  <th className="px-4 py-2.5 text-center">請求</th>
                  <th className="px-4 py-2.5 text-center">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {new Date(log.startedAt).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 max-w-48 truncate">{log.taskName}</div>
                      {log.workType && <div className="text-xs text-gray-400">{log.workType.name}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {log.client && <div>{log.client.name}</div>}
                      {log.project && <div>{log.project.name}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-gray-900">
                      {minutesToHHMM(log.durationMinutes)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={log.isBillable ? "success" : "secondary"}>
                        {log.isBillable ? "可" : "不可"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Link href={`/logs/${log.id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
