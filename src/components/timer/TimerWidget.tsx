"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Play, Square, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { secondsToHHMMSS } from "@/lib/utils"
import { useTimerStore } from "@/stores/timer"

interface Option { id: string; name: string }

interface TimerWidgetProps {
  clients: Option[]
  workTypes: Option[]
  onLogCreated?: () => void
}

export function TimerWidget({ clients, workTypes, onLogCreated }: TimerWidgetProps) {
  const { data: session } = useSession()
  const { timerId, elapsedSeconds, taskName: storeTaskName, initTimer, clearTimer } = useTimerStore()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // フォーム状態
  const [form, setForm] = useState({
    clientId: "",
    contractId: "",
    projectId: "",
    workTypeId: "",
    taskName: "",
    memo: "",
  })

  const [contracts, setContracts] = useState<Option[]>([])
  const [projects, setProjects] = useState<Option[]>([])

  // マウント時にアクティブタイマーを取得
  useEffect(() => {
    fetch("/api/timers")
      .then((r) => r.json())
      .then((timer) => {
        if (timer?.id) {
          initTimer(
            timer.id,
            new Date(timer.startedAt),
            timer.taskName,
            timer.project?.name
          )
        }
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // クライアント変更時に契約を取得
  useEffect(() => {
    if (!form.clientId) { setContracts([]); setProjects([]); return }
    fetch(`/api/contracts?clientId=${form.clientId}`)
      .then((r) => r.json())
      .then(setContracts)
  }, [form.clientId])

  // 契約変更時にプロジェクトを取得
  useEffect(() => {
    if (!form.contractId) { setProjects([]); return }
    fetch(`/api/projects?contractId=${form.contractId}`)
      .then((r) => r.json())
      .then(setProjects)
  }, [form.contractId])

  const handleStart = async () => {
    if (timerId) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/timers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? "起動に失敗しました")
      initTimer(data.id, new Date(data.startedAt), data.taskName, data.project?.name)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setLoading(false)
    }
  }

  const handleStop = async () => {
    if (!timerId) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/timers/${timerId}`, { method: "DELETE" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? "停止に失敗しました")
      clearTimer()
      setForm({ clientId: "", contractId: "", projectId: "", workTypeId: "", taskName: "", memo: "" })
      onLogCreated?.()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setLoading(false)
    }
  }

  const handleDiscard = async () => {
    if (!timerId || !confirm("タイマーを破棄しますか？記録は保存されません。")) return
    setLoading(true)
    try {
      await fetch(`/api/timers/${timerId}?discard=true`, { method: "DELETE" })
      clearTimer()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* タイマー表示 */}
      <div className={`p-8 text-center ${timerId ? "bg-indigo-600" : "bg-gray-50"}`}>
        <p className={`font-mono text-6xl font-bold tabular-nums ${timerId ? "text-white" : "text-gray-300"}`}>
          {secondsToHHMMSS(elapsedSeconds)}
        </p>
        {timerId && storeTaskName && (
          <p className="mt-2 text-indigo-200 text-sm truncate">{storeTaskName}</p>
        )}
      </div>

      {/* フォーム（タイマー停止中のみ表示） */}
      {!timerId && (
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>クライアント</Label>
              <Select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value, contractId: "", projectId: "" })}
              >
                <option value="">選択してください</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>

            <div className="space-y-1">
              <Label>契約</Label>
              <Select
                value={form.contractId}
                onChange={(e) => setForm({ ...form, contractId: e.target.value, projectId: "" })}
                disabled={!form.clientId}
              >
                <option value="">選択してください</option>
                {contracts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>

            <div className="space-y-1">
              <Label>プロジェクト</Label>
              <Select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                disabled={!form.contractId}
              >
                <option value="">選択してください</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>

            <div className="space-y-1">
              <Label>作業種別</Label>
              <Select
                value={form.workTypeId}
                onChange={(e) => setForm({ ...form, workTypeId: e.target.value })}
              >
                <option value="">選択してください</option>
                {workTypes.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>タスク名</Label>
            <Input
              placeholder="何をしていますか？"
              value={form.taskName}
              onChange={(e) => setForm({ ...form, taskName: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <Label>メモ</Label>
            <Textarea
              placeholder="作業メモ（任意）"
              rows={2}
              value={form.memo}
              onChange={(e) => setForm({ ...form, memo: e.target.value })}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="mx-6 mb-4 px-3 py-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* アクションボタン */}
      <div className="px-6 pb-6 flex gap-3">
        {!timerId ? (
          <Button className="flex-1" onClick={handleStart} disabled={loading}>
            <Play className="h-4 w-4" />
            タイマー開始
          </Button>
        ) : (
          <>
            <Button className="flex-1" onClick={handleStop} disabled={loading}>
              <Square className="h-4 w-4" />
              停止して保存
            </Button>
            <Button variant="outline" onClick={handleDiscard} disabled={loading}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
