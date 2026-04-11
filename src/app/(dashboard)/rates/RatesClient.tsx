"use client"

import { useState } from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { memberRateSchema, type MemberRateInput } from "@/lib/validations/user"

interface RateRow {
  id: string
  costRate: number
  billingRate: number
  validFrom: Date
  validTo: Date | null
  user: { id: string; name: string | null; email: string }
  client: { id: string; name: string } | null
  project: { id: string; name: string } | null
}

interface UserRow { id: string; name: string | null; email: string; defaultCostRate: number | null; defaultBillingRate: number | null }
interface Option { id: string; name: string }

export function RatesClient({
  memberRates: initial, users, clients, projects,
}: { memberRates: RateRow[]; users: UserRow[]; clients: Option[]; projects: Option[] }) {
  const [rates, setRates] = useState(initial)
  const [editTarget, setEditTarget] = useState<RateRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  const refresh = async () => {
    const res = await fetch("/api/member-rates")
    setRates(await res.json())
  }

  const handleDelete = async (id: string) => {
    if (!confirm("この単価設定を削除しますか？")) return
    await fetch(`/api/member-rates/${id}`, { method: "DELETE" })
    refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">単価管理</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> 単価設定を追加
        </Button>
      </div>

      {/* デフォルト単価一覧 */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">デフォルト単価（メンバー別）</h3>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">メンバー</th>
                <th className="px-4 py-3 text-right">デフォルト原価単価</th>
                <th className="px-4 py-3 text-right">デフォルト請求単価</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.name ?? u.email}</td>
                  <td className="px-4 py-3 text-right font-mono text-gray-700">
                    {u.defaultCostRate ? `${formatCurrency(Number(u.defaultCostRate))}/h` : <span className="text-gray-400">未設定</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-700">
                    {u.defaultBillingRate ? `${formatCurrency(Number(u.defaultBillingRate))}/h` : <span className="text-gray-400">未設定</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* プロジェクト/クライアント固有単価 */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">固有単価設定</h3>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">メンバー</th>
                <th className="px-4 py-3 text-left">対象</th>
                <th className="px-4 py-3 text-right">原価単価</th>
                <th className="px-4 py-3 text-right">請求単価</th>
                <th className="px-4 py-3 text-left">有効期間</th>
                <th className="px-4 py-3 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rates.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.user.name ?? r.user.email}</td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    {r.project ? (
                      <div><Badge variant="default" className="text-xs">プロジェクト</Badge> {r.project.name}</div>
                    ) : r.client ? (
                      <div><Badge variant="secondary" className="text-xs">クライアント</Badge> {r.client.name}</div>
                    ) : (
                      <Badge variant="outline" className="text-xs">デフォルト</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-700">{formatCurrency(Number(r.costRate))}/h</td>
                  <td className="px-4 py-3 text-right font-mono text-gray-700">{formatCurrency(Number(r.billingRate))}/h</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(r.validFrom).toLocaleDateString("ja-JP")} 〜 {r.validTo ? new Date(r.validTo).toLocaleDateString("ja-JP") : "無期限"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex gap-1 justify-center">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditTarget(r)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => handleDelete(r.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {rates.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">固有単価設定がありません</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="単価設定を追加">
        <RateForm users={users} clients={clients} projects={projects}
          onSubmit={async (data) => {
            const res = await fetch("/api/member-rates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
            if (!res.ok) throw new Error("作成に失敗しました")
            setShowCreate(false); refresh()
          }}
          onCancel={() => setShowCreate(false)}
        />
      </Dialog>

      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} title="単価設定を編集">
        {editTarget && (
          <RateForm users={users} clients={clients} projects={projects}
            defaultValues={{
              userId: editTarget.user.id,
              clientId: editTarget.client?.id,
              projectId: editTarget.project?.id,
              costRate: Number(editTarget.costRate),
              billingRate: Number(editTarget.billingRate),
            }}
            onSubmit={async (data) => {
              const res = await fetch(`/api/member-rates/${editTarget.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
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

function RateForm({ users, clients, projects, defaultValues, onSubmit, onCancel, submitLabel = "作成" }: {
  users: UserRow[]; clients: Option[]; projects: Option[]
  defaultValues?: Partial<MemberRateInput>
  onSubmit: (data: MemberRateInput) => Promise<void>
  onCancel: () => void
  submitLabel?: string
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<MemberRateInput>({
    resolver: zodResolver(memberRateSchema),
    defaultValues,
  })

  const submit = async (data: MemberRateInput) => {
    setSubmitting(true); setError(null)
    try { await onSubmit(data) }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー") }
    finally { setSubmitting(false) }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1">
          <Label>メンバー *</Label>
          <Select {...register("userId")}>
            <option value="">選択してください</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name ?? u.email}</option>)}
          </Select>
          {errors.userId && <p className="text-xs text-red-500">{errors.userId.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>クライアント（任意）</Label>
          <Select {...register("clientId")}>
            <option value="">デフォルト</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="space-y-1">
          <Label>プロジェクト（任意）</Label>
          <Select {...register("projectId")}>
            <option value="">デフォルト</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </div>
        <div className="space-y-1">
          <Label>原価単価（円/時）*</Label>
          <Input type="number" min={0} {...register("costRate")} />
          {errors.costRate && <p className="text-xs text-red-500">{errors.costRate.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>請求単価（円/時）*</Label>
          <Input type="number" min={0} {...register("billingRate")} />
          {errors.billingRate && <p className="text-xs text-red-500">{errors.billingRate.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>有効開始日</Label>
          <Input type="date" {...register("validFrom")} />
        </div>
        <div className="space-y-1">
          <Label>有効終了日</Label>
          <Input type="date" {...register("validTo")} />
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
