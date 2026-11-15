import { describe, expect, it } from 'vitest'
import { buildWorkoutLogCsv } from './workoutLogExport'
import type { HistoryItem } from './useWorkoutHistory'

const set = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `s${n}`, workoutId: 'w1', day: '2026-11-10', exercise: 'Bench Press', category: 'chest', reps: 8, weight: 60,
  isWarmup: false, order: n, createdAt: 0, restSecondsBefore: n === 1 ? null : 90, ...extra,
})

const logItem = {
  kind: 'log', id: 'w1', at: Date.parse('2026-11-10T18:00:00'), title: 'Push day', type: 'Strength · Element 26',
  workout: { id: 'w1', day: '2026-11-10', split: 'push', notes: 'Felt strong, "easy" day', linkedActivityId: null, createdAt: 0, source: 'element26', startedAtEpochMs: Date.parse('2026-11-10T18:00:00'), finishedAtEpochMs: Date.parse('2026-11-10T18:45:00'), sets: [set(2, { note: 'last rep slow' }), set(1)] },
} as unknown as HistoryItem

describe('buildWorkoutLogCsv', () => {
  it('writes one row per set in order, with rests, notes and the workout details', () => {
    const lines = buildWorkoutLogCsv([logItem], 'metric').split('\n')
    expect(lines[0]).toContain('exercise,muscle_group,set_type,reps,weight_kg,rest_before_sec')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('Push day')
    expect(lines[1]).toContain('"Felt strong, ""easy"" day"')
    expect(lines[1]).toContain(',45,')
    expect(lines[1]).toContain(',1,Bench Press,Chest,working,8,60,,')
    expect(lines[2]).toContain(',2,Bench Press,Chest,working,8,60,90,')
    expect(lines[2]).toContain('last rep slow')
  })

  it('converts weights to pounds for imperial units', () => {
    const csv = buildWorkoutLogCsv([logItem], 'imperial')
    expect(csv).toContain('weight_lb')
    expect(csv).toContain(',132.3,')
  })

  it('skips workouts that are still on the band', () => {
    const pending = { kind: 'pending', id: 'p', at: 0, title: 'x', type: 'x' } as unknown as HistoryItem
    expect(buildWorkoutLogCsv([pending], 'metric').split('\n')).toHaveLength(1)
  })
})
