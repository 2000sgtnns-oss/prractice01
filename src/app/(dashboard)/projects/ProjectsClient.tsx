"use client"

import { useState } from "react"
import { Plus, Pencil, FolderOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { hasPermission } from "@/lib/permissions"
import type { Role } from "@prisma/client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { projectSchema, type ProjectInput } from "@/lib/validations/project"

interface ProjectRow {
  id: string
  name: string
  code: string | null
  status: string
  estimatedHours: number | null
  contract: { id: string; name: string }
  _count: { workLogs: number }
}

interface Option { id: string; name: string }

const statusLabel: Record<string, { label: string; variant: "success" | "secondary" | "warning" | "destructive" }> = {
  ACTIVE: { label: "進行中", variant: "success" },
  ON_HOLD: { label: "保留", variant: "warning" },
  COMPLETED: { label: "完了", variant: "secondary" },
  CANCELLED: { label: "キャンセル", variant: "destructive" },
}

export function ProjectsClient({
  projects: initial, clients, actualMap, role,
}: {
  projects: ProjectRow[]
  clients: Option[]
  actualMap: Record<string, number>
  role: Role
}) {
  const [projects, setProjects] = useState(initial)
  const [editTarget, setEditTarget] = useState<ProjectRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const canWrite = hasPermission(role, "projects:write")

  const refresh = async () => {
    const res = await fetch("/api/projects")
    setProjects(await res.json())
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">プロジェクト</h2>
        {canWrite && (
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" /> 新規追加
          </Button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">プロジェクト名</th>
              <th className="px-4 py-3 text-left">契約</th>
              <th className="px-4 py-3 text-right">想定工数</th>
              <th className="px-4 py-3 text-right">実績工数</th>
              <th className="px-4 py-3 text-left">進捗</th>
              <th className="px-4 py-3 text-center">状態</th>
              {canWrite && <th className="px-4 py-3 text-center">操作</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {projects.map((p) => {
              const actual = actualMap[p.id] ?? 0
              const estimated = p.estimatedHours ? Number(p.estimatedHours) : null
              const progress = estimated ? Math.min(100, Math.round((actual / estimated) * 100)) : null
              const st = statusLabel[p.status] ?? statusLabel.ACTIVE

              return (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-gray-400" />
                      <div>
                        <div className="font-medium text-gray-900">{p.name}</div>
                        {p.code && <div className="text-xs text-gray-400">{p.code}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{p.contract.name}</td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {estimated ? `${estimated}h` : "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-700">{actual.toFixed(1)}h</td>
                  <td className="px-4 py-3 w-32">
                    {progress !== null ? (
                      <div className="space-y-1">
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${progress >= 90 ? "bg-red-500" : progress >= 70 ? "bg-yellow-500" : "bg-indigo-500"}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">{progress}%</span>
                      </div>
                    ) : "-"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-center">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditTarget(p)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              )
            })}
            {projects.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">プロジェクトがありません</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="プロジェクトを追加">
        <ProjectForm clients={clients}
          onSubmit={async (data) => {
            const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
            if (!res.ok) throw new Error("作成に失敗しました")
            setShowCreate(false); refresh()
          }}
          onCancel={() => setShowCreate(false)}
        />
      </Dialog>

      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} title="プロジェクトを編集">
        {editTarget && (
          <ProjectForm clients={clients}
            defaultValues={{ ...editTarget, clientId: "" }}
            onSubmit={async (data) => {
              const res = await fetch(`/api/projects/${editTarget.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
              if (!res.ok) throw new Error("更新に失敗しました")
              setEditTarget(null); refresh()
            }}
            onCancel={() => setEditTarget(null)} submitLabel="更新"
          />
        )}
      </Dialog>
    </div>
  )
}

function ProjectForm({ clients, defaultValues, onSubmit, onCancel, submitLabel = "作成" }: {
  clients: Option[]
  defaultValues?: Partial<ProjectInput>
  onSubmit: (data: ProjectInput) => Promise<void>
  onCancel: () => void
  submitLabel?: string
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contracts, setContracts] = useState<Option[]>([])
  const { register, watch, setValue, handleSubmit, formState: { errors } } = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: { status: "ACTIVE", ...defaultValues },
  })
  const watchClientId = watch("clientId")

  const loadContracts = async (clientId: string) => {
    const res = await fetch(`/api/contracts?clientId=${clientId}`)
    setContracts(await res.json())
  }

  const submit = async (data: ProjectInput) => {
    setSubmitting(true); setError(null)
    try { await onSubmit(data) }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー") }
    finally { setSubmitting(false) }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>クライアント *</Label>
          <Select value={watchClientId} onChange={(e) => {
            setValue("clientId", e.target.value)
            setValue("contractId", "")
            loadContracts(e.target.value)
          }}>
            <option value="">選択してください</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="space-y-1">
          <Label>契約 *</Label>
          <Select {...register("contractId")}>
            <option value="">選択してください</option>
            {contracts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          {errors.contractId && <p className="text-xs text-red-500">{errors.contractId.message}</p>}
        </div>
        <div className="col-span-2 space-y-1">
          <Label>プロジェクト名 *</Label>
          <Input {...register("name")} />
          {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>コード</Label>
          <Input {...register("code")} placeholder="PRJ-001" />
        </div>
        <div className="space-y-1">
          <Label>ステータス</Label>
          <Select {...register("status")}>
            <option value="ACTIVE">進行中</option>
            <option value="ON_HOLD">保留</option>
            <option value="COMPLETED">完了</option>
            <option value="CANCELLED">キャンセル</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>想定工数（時間）</Label>
          <Input type="number" min={0} {...register("estimatedHours")} />
        </div>
        <div className="space-y-1">
          <Label>開始日</Label>
          <Input type="date" {...register("startDate")} />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>備考</Label>
          <Textarea {...register("notes")} rows={2} />
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={submitting}>{submitting ? "保存中..." : submitLabel}</Button>
      </div>
    </form>
  )
}
