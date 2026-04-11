"use client"

import { useState, useCallback, useEffect } from "react"
import { Plus, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { LogTable } from "@/components/logs/LogTable"
import { LogForm } from "@/components/logs/LogForm"
import type { WorkLogInput } from "@/lib/validations/work-log"
import type { Role } from "@prisma/client"

interface Option { id: string; name: string }
interface TagOption { id: string; name: string; color: string }

interface LogsClientProps {
  currentUser: { id: string; role: Role }
  users: Option[]
  clients: Option[]
  workTypes: Option[]
  tags: TagOption[]
  nonBillableReasons: Option[]
}

export function LogsClient({ currentUser, users, clients, workTypes, tags, nonBillableReasons }: LogsClientProps) {
  const [logs, setLogs] = useState<unknown[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [showFilter, setShowFilter] = useState(false)

  const [filters, setFilters] = useState({
    userId: currentUser.role === "MEMBER" ? currentUser.id : "",
    clientId: "",
    projectId: "",
    workTypeId: "",
    isBillable: "",
    isLocked: "",
    status: "",
    startedFrom: "",
    startedTo: "",
  })

  const perPage = 50
  const isTeam = currentUser.role === "ADMIN" || currentUser.role === "MANAGER"

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    params.set("page", String(page))
    params.set("perPage", String(perPage))

    const res = await fetch(`/api/work-logs?${params}`)
    const data = await res.json()
    setLogs(data.data ?? [])
    setTotal(data.total ?? 0)
    setLoading(false)
  }, [filters, page])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const handleCreate = async (data: WorkLogInput) => {
    const res = await fetch("/api/work-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error?.message ?? "作成に失敗しました")
    }
    setShowCreate(false)
    fetchLogs()
  }

  const handleLock = async (id: string) => {
    await fetch(`/api/work-logs/${id}/lock`, { method: "POST" })
    fetchLogs()
  }

  const handleUnlock = async (id: string) => {
    if (!confirm("ロックを解除しますか？")) return
    await fetch(`/api/work-logs/${id}/lock`, { method: "DELETE" })
    fetchLogs()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("このログを削除しますか？")) return
    await fetch(`/api/work-logs/${id}`, { method: "DELETE" })
    fetchLogs()
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">作業ログ</h2>
          <p className="text-sm text-gray-500 mt-0.5">{total}件</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowFilter(!showFilter)}>
            <Filter className="h-4 w-4" /> フィルタ
          </Button>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" /> ログ追加
          </Button>
        </div>
      </div>

      {/* フィルタパネル */}
      {showFilter && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          {isTeam && (
            <div className="space-y-1">
              <label className="text-xs text-gray-500">担当者</label>
              <Select value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value })}>
                <option value="">全員</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </Select>
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs text-gray-500">クライアント</label>
            <Select value={filters.clientId} onChange={(e) => setFilters({ ...filters, clientId: e.target.value })}>
              <option value="">すべて</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-gray-500">請求可否</label>
            <Select value={filters.isBillable} onChange={(e) => setFilters({ ...filters, isBillable: e.target.value })}>
              <option value="">すべて</option>
              <option value="true">請求可</option>
              <option value="false">請求不可</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-gray-500">ロック状態</label>
            <Select value={filters.isLocked} onChange={(e) => setFilters({ ...filters, isLocked: e.target.value })}>
              <option value="">すべて</option>
              <option value="false">未ロック</option>
              <option value="true">ロック済み</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-gray-500">開始日（From）</label>
            <Input type="date" value={filters.startedFrom} onChange={(e) => setFilters({ ...filters, startedFrom: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-gray-500">開始日（To）</label>
            <Input type="date" value={filters.startedTo} onChange={(e) => setFilters({ ...filters, startedTo: e.target.value })} />
          </div>
          <div className="flex items-end">
            <Button variant="outline" size="sm" onClick={() => setFilters({ userId: isTeam ? "" : currentUser.id, clientId: "", projectId: "", workTypeId: "", isBillable: "", isLocked: "", status: "", startedFrom: "", startedTo: "" })}>
              リセット
            </Button>
          </div>
        </div>
      )}

      {/* テーブル */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">読み込み中...</div>
        ) : (
          <LogTable
            logs={logs as Parameters<typeof LogTable>[0]["logs"]}
            role={currentUser.role}
            currentUserId={currentUser.id}
            showUser={isTeam}
            onLock={handleLock}
            onUnlock={handleUnlock}
            onDelete={handleDelete}
            onRefresh={fetchLogs}
          />
        )}
      </div>

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>{(page - 1) * perPage + 1}〜{Math.min(page * perPage, total)} / {total}件</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>前へ</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>次へ</Button>
          </div>
        </div>
      )}

      {/* 新規作成ダイアログ */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="作業ログを追加" className="max-w-2xl">
        <LogForm
          currentUserId={currentUser.id}
          users={users}
          clients={clients}
          workTypes={workTypes}
          tags={tags}
          nonBillableReasons={nonBillableReasons}
          onSubmit={handleCreate}
          onCancel={() => setShowCreate(false)}
          submitLabel="作成"
        />
      </Dialog>
    </div>
  )
}
