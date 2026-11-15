import { toCsv } from '../../lib/csv'
import { convertWeight, type UnitSystem } from '../../lib/units'
import { sportLabel, type HistoryItem } from './useWorkoutHistory'

const round1 = (n: number) => Math.round(n * 10) / 10

const localDate = (t: number | null) => {
  if (t == null) return ''
  const d = new Date(t)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const localTime = (t: number | null) =>
  t == null ? '' : new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

const words = (raw: string | null | undefined) =>
  raw ? raw.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : ''

/**
 * Every workout as one spreadsheet: one row per set (exercise, reps, weight, rest, notes),
 * with the workout's own details on each row. Workouts with no sets get a single row.
 * Oldest first, so it reads like a training diary.
 */
export function buildWorkoutLogCsv(items: HistoryItem[], units: UnitSystem): string {
  const weightCol = units === 'imperial' ? 'weight_lb' : 'weight_kg'
  const columns = [
    'date', 'time', 'workout', 'type', 'source', 'duration_min', 'avg_hr', 'max_hr', 'calories', 'workout_notes',
    'set', 'exercise', 'muscle_group', 'set_type', 'reps', weightCol, 'rest_before_sec', 'set_duration_sec', 'rpe', 'rir', 'side', 'technique', 'personal_record', 'set_notes',
  ]
  const rows: unknown[][] = []
  const done = items.filter((i) => i.kind !== 'pending').sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
  const w = (kg: number | null | undefined) => (kg == null ? '' : round1(convertWeight(kg, units)))

  for (const i of done) {
    if (i.kind === 'band') {
      const a = i.activity
      const head = [localDate(i.at), localTime(i.at), i.title, sportLabel(a), 'band', a.elapsed != null ? Math.round(a.elapsed / 60) : '', a.avgHr ?? '', a.maxHr ?? '', a.calories ?? '', i.entry?.notes ?? '']
      const sets = a.sets ?? []
      if (sets.length === 0) rows.push([...head, ...Array(14).fill('')])
      sets.forEach((s, n) => {
        const prev = n > 0 ? sets[n - 1] : null
        let rest: number | '' = ''
        if (prev?.startTime && prev.duration != null && s.startTime) {
          const gap = (Date.parse(s.startTime) - Date.parse(prev.startTime)) / 1000 - prev.duration
          if (gap >= 0) rest = Math.round(gap)
        }
        rows.push([...head, n + 1, words(s.exercise), '', '', s.reps ?? '', w(s.weight), rest, s.duration != null ? Math.round(s.duration) : '', '', '', '', '', '', ''])
      })
    } else if (i.kind === 'log') {
      const wk = i.workout
      const mins = wk.startedAtEpochMs && wk.finishedAtEpochMs ? Math.round((wk.finishedAtEpochMs - wk.startedAtEpochMs) / 60000) : ''
      const head = [wk.day, localTime(wk.startedAtEpochMs ?? null), i.title, i.type, wk.source ?? 'manual', mins, '', '', '', wk.notes ?? '']
      const sets = [...wk.sets].sort((x, y) => x.order - y.order)
      if (sets.length === 0) rows.push([...head, ...Array(14).fill('')])
      sets.forEach((s, n) => {
        rows.push([
          ...head, n + 1, s.exercise, words(s.category), s.setType ?? (s.isWarmup ? 'warmup' : 'working'), s.reps, w(s.weight),
          s.restSecondsBefore ?? '', '', s.rpe ?? '', s.rir ?? '', s.side ?? '', s.technique ?? '', s.personalRecord ? 'yes' : '', s.note ?? '',
        ])
      })
    }
  }
  return toCsv(columns, rows)
}
