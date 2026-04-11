"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { workLogSchema, type WorkLogInput } from "@/lib/validations/work-log"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toDatetimeLocal } from "@/lib/utils"

interface Option { id: string; name: string }
interface TagOption { id: string; name: string; color: string }

interface LogFormProps {
  defaultValues?: Partial<WorkLogInput>
  currentUserId: string
  users: Option[]
  clients: Option[]
  workTypes: Option[]
  tags: TagOption[]
  nonBillableReasons: Option[]
  onSubmit: (data: WorkLogInput) => Promise<void>
  onCancel: () => void
  submitLabel?: string
}

export function LogForm({
  defaultValues,
  currentUserId,
  users,
  clients,
  workTypes,
  tags,
  nonBillableReasons,
  onSubmit,
  onCancel,
  submitLabel = "保存",
}: LogFormProps) {
  const [contracts, setContracts] = useState<Option[]>([])
  const [projects, setProjects] = useState<Option[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const now = new Date()
  const oneHourAgo = new Date(now.getTime() - 3600000)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WorkLogInput>({
    resolver: zodResolver(workLogSchema),
    defaultValues: {
      userId: currentUserId,
      priority: "MEDIUM",
      status: "DONE",
      isBillable: true,
      costRate: 0,
      billingRate: 0,
      transportationCost: 0,
      outsourcingCost: 0,
      tagIds: [],
      startedAt: toDatetimeLocal(oneHourAgo),
      endedAt: toDatetimeLocal(now),
      ...defaultValues,
    },
  })

  const watchClientId = watch("clientId")
  const watchContractId = watch("contractId")
  const watchIsBillable = watch("isBillable")
  const watchTagIds = watch("tagIds") ?? []

  useEffect(() => {
    if (!watchClientId) { setContracts([]); setProjects([]); return }
    fetch(`/api/contracts?clientId=${watchClientId}`)
      .then((r) => r.json())
      .then(setContracts)
  }, [watchClientId])

  useEffect(() => {
    if (!watchContractId) { setProjects([]); return }
    fetch(`/api/projects?contractId=${watchContractId}`)
      .then((r) => r.json())
      .then(setProjects)
  }, [watchContractId])

  const handleFormSubmit = async (data: WorkLogInput) => {
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "保存に失敗しました")
    } finally {
      setSubmitting(false)
    }
  }

  const toggleTag = (tagId: string) => {
    const current = watchTagIds
    const next = current.includes(tagId)
      ? current.filter((id) => id !== tagId)
      : [...current, tagId]
    setValue("tagIds", next)
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* 基本情報 */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">基本情報</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>担当者 *</Label>
            <Select {...register("userId")}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
            {errors.userId && <p className="text-xs text-red-500">{errors.userId.message}</p>}
          </div>

          <div className="space-y-1">
            <Label>作業種別</Label>
            <Select {...register("workTypeId")}>
              <option value="">選択してください</option>
              {workTypes.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </div>
        </div>

        <div className="col-span-2 space-y-1">
          <Label>タスク名 *</Label>
          <Input placeholder="タスク名を入力" {...register("taskName")} />
          {errors.taskName && <p className="text-xs text-red-500">{errors.taskName.message}</p>}
        </div>
      </section>

      {/* クライアント/契約/プロジェクト */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">対象</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label>クライアント</Label>
            <Select {...register("clientId")} onChange={(e) => {
              setValue("clientId", e.target.value)
              setValue("contractId", "")
              setValue("projectId", "")
            }}>
              <option value="">未選択</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>

          <div className="space-y-1">
            <Label>契約</Label>
            <Select {...register("contractId")} disabled={!watchClientId} onChange={(e) => {
              setValue("contractId", e.target.value)
              setValue("projectId", "")
            }}>
              <option value="">未選択</option>
              {contracts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>

          <div className="space-y-1">
            <Label>プロジェクト</Label>
            <Select {...register("projectId")} disabled={!watchContractId}>
              <option value="">未選択</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
        </div>
      </section>

      {/* 日時 */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">日時</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>開始日時 *</Label>
            <Input type="datetime-local" {...register("startedAt")} />
            {errors.startedAt && <p className="text-xs text-red-500">{errors.startedAt.message}</p>}
          </div>
          <div className="space-y-1">
            <Label>終了日時 *</Label>
            <Input type="datetime-local" {...register("endedAt")} />
            {errors.endedAt && <p className="text-xs text-red-500">{errors.endedAt.message}</p>}
          </div>
        </div>
      </section>

      {/* ステータス/優先度 */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">ステータス</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>優先度</Label>
            <Select {...register("priority")}>
              <option value="LOW">低</option>
              <option value="MEDIUM">中</option>
              <option value="HIGH">高</option>
              <option value="URGENT">緊急</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>ステータス</Label>
            <Select {...register("status")}>
              <option value="DRAFT">下書き</option>
              <option value="IN_PROGRESS">進行中</option>
              <option value="DONE">完了</option>
            </Select>
          </div>
        </div>

        {/* タグ */}
        <div className="space-y-2">
          <Label>タグ</Label>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  watchTagIds.includes(tag.id)
                    ? "text-white border-transparent"
                    : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                }`}
                style={watchTagIds.includes(tag.id) ? { backgroundColor: tag.color, borderColor: tag.color } : {}}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 請求 */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">請求</h3>
        <div className="flex items-center gap-3">
          <input type="checkbox" id="isBillable" {...register("isBillable")} className="rounded" />
          <Label htmlFor="isBillable">請求可能</Label>
        </div>

        {!watchIsBillable && (
          <div className="space-y-1">
            <Label>請求不可理由</Label>
            <Select {...register("nonBillableReasonId")}>
              <option value="">選択してください</option>
              {nonBillableReasons.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>原価単価（円/時）</Label>
            <Input type="number" min={0} {...register("costRate")} />
          </div>
          <div className="space-y-1">
            <Label>請求単価（円/時）</Label>
            <Input type="number" min={0} {...register("billingRate")} />
          </div>
        </div>
      </section>

      {/* その他費用 */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">その他費用</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>交通費（円）</Label>
            <Input type="number" min={0} {...register("transportationCost")} />
          </div>
          <div className="space-y-1">
            <Label>外注費（円）</Label>
            <Input type="number" min={0} {...register("outsourcingCost")} />
          </div>
        </div>
      </section>

      {/* メモ */}
      <div className="space-y-1">
        <Label>作業メモ</Label>
        <Textarea placeholder="作業内容のメモ（任意）" rows={3} {...register("memo")} />
      </div>

      {error && (
        <div className="px-3 py-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{error}</div>
      )}

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "保存中..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
