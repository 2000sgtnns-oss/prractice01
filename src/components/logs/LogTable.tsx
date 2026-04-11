"use client"

import { useState } from "react"
import Link from "next/link"
import { Pencil, Lock, Unlock, Trash2, ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { minutesToHHMM, formatDateTime, calcRevenue, calcCost, formatCurrency } from "@/lib/utils"
import type { Role } from "@prisma/client"

interface WorkLogRow {
  id: string
  taskName: string
  startedAt: string | Date
  endedAt: string | Date
  durationMinutes: number
  isBillable: boolean
  isLocked: boolean
  status: string
  priority: string
  costRate: number
  billingRate: number
  transportationCost: number
  outsourcingCost: number
  user?: { id: string; name: string | null }
  client?: { id: string; name: string } | null
  project?: { id: string; name: string } | null
  workType?: { id: string; name: string } | null
  tags?: { id: string; name: string; color: string }[]
}

interface LogTableProps {
  logs: WorkLogRow[]
  role: Role
  currentUserId: string
  showUser?: boolean
  onLock: (id: string) => void
  onUnlock: (id: string) => void
  onDelete: (id: string) => void
  onRefresh: () => void
}

const priorityBadge: Record<string, { label: string; variant: "default" | "warning" | "destructive" | "secondary" }> = {
  LOW: { label: "低", variant: "secondary" },
  MEDIUM: { label: "中", variant: "default" },
  HIGH: { label: "高", variant: "warning" },
  URGENT: { label: "緊急", variant: "destructive" },
}

const statusBadge: Record<string, { label: string; variant: "default" | "secondary" | "success" | "outline" }> = {
  DRAFT: { label: "下書き", variant: "secondary" },
  IN_PROGRESS: { label: "進行中", variant: "default" },
  DONE: { label: "完了", variant: "success" },
  LOCKED: { label: "ロック", variant: "outline" },
}

export function LogTable({
  logs,
  role,
  currentUserId,
  showUser = false,
  onLock,
  onUnlock,
  onDelete,
}: LogTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const toggleAll = () => {
    if (selected.size === logs.length) setSelected(new Set())
    else setSelected(new Set(logs.map((l) => l.id)))
  }

  const canEdit = (log: WorkLogRow) =>
    !log.isLocked && (log.user?.id === currentUserId || role === "ADMIN" || role === "MANAGER")

  return (
    <div className="overflow-x-auto">
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2 bg-indigo-50 border-b text-sm text-indigo-700">
          <span>{selected.size}件選択中</span>
          <Button size="sm" variant="outline" onClick={() => setSelected(new Set())}>選択解除</Button>
          {/* TODO: 一括操作ボタンをここに追加 */}
        </div>
      )}

      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
          <tr>
            <th className="w-10 px-4 py-3">
              <input type="checkbox" checked={selected.size === logs.length && logs.length > 0} onChange={toggleAll} />
            </th>
            <th className="px-4 py-3 text-left">日時</th>
            {showUser && <th className="px-4 py-3 text-left">担当者</th>}
            <th className="px-4 py-3 text-left">タスク名</th>
            <th className="px-4 py-3 text-left">プロジェクト</th>
            <th className="px-4 py-3 text-left">種別</th>
            <th className="px-4 py-3 text-right">時間</th>
            <th className="px-4 py-3 text-center">請求</th>
            <th className="px-4 py-3 text-center">優先度</th>
            <th className="px-4 py-3 text-center">状態</th>
            {(role === "ADMIN" || role === "MANAGER") && (
              <th className="px-4 py-3 text-right">売上換算</th>
            )}
            <th className="px-4 py-3 text-center">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {logs.length === 0 && (
            <tr>
              <td colSpan={12} className="px-4 py-8 text-center text-gray-400">
                ログがありません
              </td>
            </tr>
          )}
          {logs.map((log) => {
            const revenue = calcRevenue(log.durationMinutes, Number(log.billingRate))
            const pri = priorityBadge[log.priority] ?? priorityBadge.MEDIUM
            const st = statusBadge[log.status] ?? statusBadge.DONE

            return (
              <tr key={log.id} className={`hover:bg-gray-50 ${log.isLocked ? "bg-gray-50 opacity-75" : ""}`}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selected.has(log.id)} onChange={() => toggleSelect(log.id)} />
                </td>

                <td className="px-4 py-3 whitespace-nowrap text-gray-600 text-xs">
                  {formatDateTime(log.startedAt)}
                </td>

                {showUser && (
                  <td className="px-4 py-3 text-gray-700">
                    {log.user?.name ?? "-"}
                  </td>
                )}

                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900 max-w-48 truncate">{log.taskName}</div>
                  {log.tags && log.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {log.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="px-1.5 py-0.5 rounded text-xs text-white"
                          style={{ backgroundColor: tag.color }}
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                </td>

                <td className="px-4 py-3 text-gray-600 text-xs">
                  {log.client && <div className="font-medium">{log.client.name}</div>}
                  {log.project && <div>{log.project.name}</div>}
                </td>

                <td className="px-4 py-3 text-gray-600 text-xs">{log.workType?.name ?? "-"}</td>

                <td className="px-4 py-3 text-right font-mono font-medium text-gray-900">
                  {minutesToHHMM(log.durationMinutes)}
                </td>

                <td className="px-4 py-3 text-center">
                  <Badge variant={log.isBillable ? "success" : "secondary"}>
                    {log.isBillable ? "可" : "不可"}
                  </Badge>
                </td>

                <td className="px-4 py-3 text-center">
                  <Badge variant={pri.variant}>{pri.label}</Badge>
                </td>

                <td className="px-4 py-3 text-center">
                  {log.isLocked ? (
                    <Badge variant="outline">🔒 ロック</Badge>
                  ) : (
                    <Badge variant={st.variant}>{st.label}</Badge>
                  )}
                </td>

                {(role === "ADMIN" || role === "MANAGER") && (
                  <td className="px-4 py-3 text-right text-xs font-mono text-gray-700">
                    {log.isBillable ? formatCurrency(revenue) : "-"}
                  </td>
                )}

                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1">
                    <Link href={`/logs/${log.id}`}>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </Link>

                    {(role === "ADMIN" || role === "MANAGER") && (
                      log.isLocked ? (
                        role === "ADMIN" && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-orange-500" onClick={() => onUnlock(log.id)}>
                            <Unlock className="h-3.5 w-3.5" />
                          </Button>
                        )
                      ) : (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => onLock(log.id)}>
                          <Lock className="h-3.5 w-3.5" />
                        </Button>
                      )
                    )}

                    {canEdit(log) && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => onDelete(log.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
