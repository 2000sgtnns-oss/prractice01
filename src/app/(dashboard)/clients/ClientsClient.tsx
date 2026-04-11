"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { hasPermission } from "@/lib/permissions"
import type { Role } from "@prisma/client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { clientSchema, type ClientInput } from "@/lib/validations/client"

interface ClientRow {
  id: string
  name: string
  code: string | null
  contactName: string | null
  contactEmail: string | null
  isActive: boolean
  _count: { contracts: number }
}

export function ClientsClient({ clients: initialClients, role }: { clients: ClientRow[]; role: Role }) {
  const [clients, setClients] = useState(initialClients)
  const [editTarget, setEditTarget] = useState<ClientRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const router = useRouter()
  const canWrite = hasPermission(role, "clients:write")

  const refresh = async () => {
    const res = await fetch("/api/clients")
    const data = await res.json()
    setClients(data)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">クライアント</h2>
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
              <th className="px-4 py-3 text-left">クライアント名</th>
              <th className="px-4 py-3 text-left">コード</th>
              <th className="px-4 py-3 text-left">担当者</th>
              <th className="px-4 py-3 text-left">メール</th>
              <th className="px-4 py-3 text-center">契約数</th>
              <th className="px-4 py-3 text-center">状態</th>
              {canWrite && <th className="px-4 py-3 text-center">操作</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {clients.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="font-medium text-gray-900">{c.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-500">{c.code ?? "-"}</td>
                <td className="px-4 py-3 text-gray-600">{c.contactName ?? "-"}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{c.contactEmail ?? "-"}</td>
                <td className="px-4 py-3 text-center">{c._count.contracts}</td>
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
            {clients.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">クライアントがありません</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="クライアントを追加">
        <ClientForm
          onSubmit={async (data) => {
            const res = await fetch("/api/clients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
            if (!res.ok) throw new Error("作成に失敗しました")
            setShowCreate(false)
            refresh()
          }}
          onCancel={() => setShowCreate(false)}
        />
      </Dialog>

      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} title="クライアントを編集">
        {editTarget && (
          <ClientForm
            defaultValues={editTarget}
            onSubmit={async (data) => {
              const res = await fetch(`/api/clients/${editTarget.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
              if (!res.ok) throw new Error("更新に失敗しました")
              setEditTarget(null)
              refresh()
            }}
            onCancel={() => setEditTarget(null)}
            submitLabel="更新"
          />
        )}
      </Dialog>
    </div>
  )
}

function ClientForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel = "作成",
}: {
  defaultValues?: Partial<ClientInput>
  onSubmit: (data: ClientInput) => Promise<void>
  onCancel: () => void
  submitLabel?: string
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: { isActive: true, ...defaultValues },
  })

  const submit = async (data: ClientInput) => {
    setSubmitting(true)
    setError(null)
    try { await onSubmit(data) }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー") }
    finally { setSubmitting(false) }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1">
          <Label>クライアント名 *</Label>
          <Input {...register("name")} placeholder="株式会社〇〇" />
          {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>管理コード</Label>
          <Input {...register("code")} placeholder="CLT-001" />
        </div>
        <div className="space-y-1">
          <Label>担当者名</Label>
          <Input {...register("contactName")} placeholder="山田 太郎" />
        </div>
        <div className="space-y-1">
          <Label>メールアドレス</Label>
          <Input type="email" {...register("contactEmail")} placeholder="contact@example.com" />
        </div>
        <div className="space-y-1">
          <Label>電話番号</Label>
          <Input {...register("phone")} placeholder="03-0000-0000" />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>住所</Label>
          <Input {...register("address")} placeholder="東京都〇〇区..." />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>インボイス登録番号</Label>
          <Input {...register("invoiceRegistrationNumber")} placeholder="T0000000000000" />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>備考</Label>
          <Textarea {...register("notes")} rows={2} />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActive" {...register("isActive")} />
          <Label htmlFor="isActive">有効</Label>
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
