"use client"

import { useState } from "react"
import { Plus, Pencil, FileText } from "lucide-react"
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
import { contractSchema, type ContractInput } from "@/lib/validations/contract"
import { formatCurrency } from "@/lib/utils"

interface ContractRow {
  id: string
  name: string
  billingType: string
  hourlyRate: number | null
  monthlyFixedAmount: number | null
  estimatedHours: number | null
  isActive: boolean
  client: { id: string; name: string }
  _count: { projects: number }
}

interface Option { id: string; name: string }

const billingTypeLabel: Record<string, string> = {
  HOURLY: "時給制",
  MONTHLY_FIXED: "月額固定",
  FIXED_PLUS_EXTRA: "固定+超過",
}

export function ContractsClient({ contracts: initial, clients, role }: { contracts: ContractRow[]; clients: Option[]; role: Role }) {
  const [contracts, setContracts] = useState(initial)
  const [editTarget, setEditTarget] = useState<ContractRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const canWrite = hasPermission(role, "contracts:write")

  const refresh = async () => {
    const res = await fetch("/api/contracts")
    setContracts(await res.json())
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">契約</h2>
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
              <th className="px-4 py-3 text-left">契約名</th>
              <th className="px-4 py-3 text-left">クライアント</th>
              <th className="px-4 py-3 text-left">請求方式</th>
              <th className="px-4 py-3 text-right">単価/月額</th>
              <th className="px-4 py-3 text-right">想定工数</th>
              <th className="px-4 py-3 text-center">プロジェクト数</th>
              <th className="px-4 py-3 text-center">状態</th>
              {canWrite && <th className="px-4 py-3 text-center">操作</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {contracts.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <span className="font-medium text-gray-900">{c.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{c.client.name}</td>
                <td className="px-4 py-3">
                  <Badge variant="outline">{billingTypeLabel[c.billingType] ?? c.billingType}</Badge>
                </td>
                <td className="px-4 py-3 text-right text-gray-700">
                  {c.billingType === "HOURLY"
                    ? (c.hourlyRate ? `${formatCurrency(Number(c.hourlyRate))}/h` : "-")
                    : (c.monthlyFixedAmount ? `${formatCurrency(Number(c.monthlyFixedAmount))}/月` : "-")}
                </td>
                <td className="px-4 py-3 text-right text-gray-600">
                  {c.estimatedHours ? `${c.estimatedHours}h` : "-"}
                </td>
                <td className="px-4 py-3 text-center">{c._count.projects}</td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={c.isActive ? "success" : "secondary"}>
                    {c.isActive ? "有効" : "無効"}
                  </Badge>
                </td>
                {canWrite && (
                  <td className="px-4 py-3 text-center">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditTarget(c)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                )}
              </tr>
            ))}
            {contracts.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">契約がありません</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="契約を追加" className="max-w-2xl">
        <ContractForm clients={clients}
          onSubmit={async (data) => {
            const res = await fetch("/api/contracts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
            if (!res.ok) throw new Error("作成に失敗しました")
            setShowCreate(false); refresh()
          }}
          onCancel={() => setShowCreate(false)}
        />
      </Dialog>

      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} title="契約を編集" className="max-w-2xl">
        {editTarget && (
          <ContractForm clients={clients}
            defaultValues={{ ...editTarget, clientId: editTarget.client.id }}
            onSubmit={async (data) => {
              const res = await fetch(`/api/contracts/${editTarget.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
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

function ContractForm({
  clients, defaultValues, onSubmit, onCancel, submitLabel = "作成",
}: {
  clients: Option[]
  defaultValues?: Partial<ContractInput>
  onSubmit: (data: ContractInput) => Promise<void>
  onCancel: () => void
  submitLabel?: string
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, watch, handleSubmit, formState: { errors } } = useForm<ContractInput>({
    resolver: zodResolver(contractSchema),
    defaultValues: { billingType: "HOURLY", taxRate: 0.1, isActive: true, ...defaultValues },
  })
  const billingType = watch("billingType")

  const submit = async (data: ContractInput) => {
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
          <Select {...register("clientId")}>
            <option value="">選択してください</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          {errors.clientId && <p className="text-xs text-red-500">{errors.clientId.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>契約名 *</Label>
          <Input {...register("name")} placeholder="Webシステム開発" />
          {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
        </div>
        <div className="col-span-2 space-y-1">
          <Label>請求方式 *</Label>
          <Select {...register("billingType")}>
            <option value="HOURLY">実作業時間 × 時給</option>
            <option value="MONTHLY_FIXED">月額固定費</option>
            <option value="FIXED_PLUS_EXTRA">固定費 + 追加工数</option>
          </Select>
        </div>

        {billingType === "HOURLY" && (
          <div className="space-y-1">
            <Label>時給（円）</Label>
            <Input type="number" min={0} {...register("hourlyRate")} />
          </div>
        )}
        {(billingType === "MONTHLY_FIXED" || billingType === "FIXED_PLUS_EXTRA") && (
          <div className="space-y-1">
            <Label>月額固定費（円）</Label>
            <Input type="number" min={0} {...register("monthlyFixedAmount")} />
          </div>
        )}
        {billingType === "FIXED_PLUS_EXTRA" && (
          <>
            <div className="space-y-1">
              <Label>基準工数（時間）</Label>
              <Input type="number" min={0} {...register("baseHours")} />
            </div>
            <div className="space-y-1">
              <Label>超過単価（円/時）</Label>
              <Input type="number" min={0} {...register("extraHourlyRate")} />
            </div>
          </>
        )}

        <div className="space-y-1">
          <Label>想定工数（時間）</Label>
          <Input type="number" min={0} {...register("estimatedHours")} />
        </div>
        <div className="space-y-1">
          <Label>月額適正工数（時間）</Label>
          <Input type="number" min={0} {...register("appropriateMonthlyHours")} />
        </div>
        <div className="space-y-1">
          <Label>締め日</Label>
          <Input type="number" min={1} max={31} placeholder="31" {...register("billingDay")} />
        </div>
        <div className="space-y-1">
          <Label>支払サイト（日数）</Label>
          <Input type="number" min={0} placeholder="30" {...register("paymentTermsDays")} />
        </div>
        <div className="space-y-1">
          <Label>消費税率</Label>
          <Input type="number" min={0} max={1} step={0.01} placeholder="0.1" {...register("taxRate")} />
        </div>
        <div className="space-y-1">
          <Label>開始日</Label>
          <Input type="date" {...register("startDate")} />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>備考</Label>
          <Textarea {...register("notes")} rows={2} />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActiveC" {...register("isActive")} />
          <Label htmlFor="isActiveC">有効</Label>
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
