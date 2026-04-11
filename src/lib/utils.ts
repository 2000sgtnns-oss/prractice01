import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 分を "HH:MM" 形式に変換 */
export function minutesToHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

/** 秒を "HH:MM:SS" 形式に変換（タイマー表示用） */
export function secondsToHHMMSS(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
}

/** 売上換算額 */
export function calcRevenue(durationMinutes: number, billingRate: number): number {
  return (durationMinutes / 60) * billingRate
}

/** 原価換算額（交通費・外注費含む） */
export function calcCost(
  durationMinutes: number,
  costRate: number,
  transportationCost = 0,
  outsourcingCost = 0
): number {
  return (durationMinutes / 60) * costRate + transportationCost + outsourcingCost
}

/** 利益換算額 */
export function calcProfit(revenue: number, cost: number): number {
  return revenue - cost
}

/** 粗利率（%） */
export function calcMarginRate(revenue: number, profit: number): number {
  if (revenue === 0) return 0
  return (profit / revenue) * 100
}

/** 金額を日本円形式にフォーマット */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(amount)
}

/** 日時を "YYYY-MM-DD HH:mm" 形式にフォーマット */
export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** 日付を "YYYY-MM-DD" 形式にフォーマット */
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}

/** datetime-local input 用に ISO 文字列を変換 */
export function toDatetimeLocal(date: Date | string): string {
  const d = new Date(date)
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offset).toISOString().slice(0, 16)
}
