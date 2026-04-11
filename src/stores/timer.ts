import { create } from "zustand"

interface TimerState {
  timerId: string | null
  startedAt: Date | null
  elapsedSeconds: number
  taskName: string | null
  projectName: string | null
  intervalId: ReturnType<typeof setInterval> | null

  initTimer: (timerId: string, startedAt: Date, taskName?: string | null, projectName?: string | null) => void
  clearTimer: () => void
  tick: () => void
}

export const useTimerStore = create<TimerState>((set, get) => ({
  timerId: null,
  startedAt: null,
  elapsedSeconds: 0,
  taskName: null,
  projectName: null,
  intervalId: null,

  initTimer: (timerId, startedAt, taskName, projectName) => {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)

    const elapsed = Math.floor((Date.now() - startedAt.getTime()) / 1000)
    const newIntervalId = setInterval(() => get().tick(), 1000)

    set({
      timerId,
      startedAt,
      elapsedSeconds: elapsed,
      taskName: taskName ?? null,
      projectName: projectName ?? null,
      intervalId: newIntervalId,
    })
  },

  clearTimer: () => {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    set({ timerId: null, startedAt: null, elapsedSeconds: 0, taskName: null, projectName: null, intervalId: null })
  },

  tick: () => set((state) => ({ elapsedSeconds: state.elapsedSeconds + 1 })),
}))
