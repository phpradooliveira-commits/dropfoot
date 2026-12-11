import type { Match } from '../types'
export const agg = (ms: Match[], id: string) => ms.reduce((s, m) => m.hg === undefined ? s : s + (m.home === id ? m.hg : m.away === id ? m.ag! : 0), 0)
/** Vencedor do confronto de ida e volta: agregado; empate -> pênaltis (sem gol fora, sem prorrogação). */
export function tieWinner(ms: Match[]): string | undefined {
  if (ms.length < 2 || ms.some(m => m.hg === undefined)) return undefined
  const a = ms[0].home, b = ms[0].away, x = agg(ms, a), y = agg(ms, b)
  if (x !== y) return x > y ? a : b
  const p = ms[1].pens; if (!p) return undefined
  return p.a.filter(Boolean).length > p.b.filter(Boolean).length ? ms[1].home : ms[1].away
}
/** `upper` (melhor campanha) decide em casa a volta. */
export const makeTie = (group: string, lower: string, upper: string, r1: number): Match[] => [
  { id: `B-${group}-1`, round: r1, group, home: lower, away: upper, leg: 1 }, { id: `B-${group}-2`, round: r1 + 1, group, home: upper, away: lower, leg: 2 }]
