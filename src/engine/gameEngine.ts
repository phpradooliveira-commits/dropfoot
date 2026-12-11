import type { DominoState, GameState, Match, SerieA } from '../types'
import { CLUBS, SERIE_B_2027, RELEGATED_2027, SERIE_A_2027 } from '../data/clubs'
import { serieBGroups, groupSchedule, serieASchedule } from './scheduleEngine'
import { newDomino, drawStone } from './dominoEngine'
import { shootout } from './penaltyEngine'
import { standings } from './standingsEngine'
import { agg, makeTie, tieWinner } from './knockoutEngine'
const KEY = 'brasileirao-save'
const rk = (id: string) => CLUBS.find(c => c.id === id)!.rank
const rand = (ids: string[]) => Object.fromEntries(ids.map(i => [i, Math.random()]))
export function buildA(): SerieA {
  const sorted = [...SERIE_A_2027].sort((x, y) => rk(x) - rk(y)); const groups: { A: string[]; B: string[] } = { A: [], B: [] }
  sorted.forEach((id, i) => groups[i % 4 === 0 || i % 4 === 3 ? 'A' : 'B'].push(id)) // serpentina A,B,B,A,A,B,B,A...
  return { groups, matches: serieASchedule(groups), round: 1, domino: newDomino(), tiebreak: rand(sorted) }
}
export function newGame(): GameState {
  const groups = serieBGroups(SERIE_B_2027, CLUBS, RELEGATED_2027)
  return { version: 1, season: 2027, phase: 'B-grupos', round: 1, groups, tiebreak: rand(SERIE_B_2027), domino: newDomino(),
    matches: [...groupSchedule('A', groups.A), ...groupSchedule('B', groups.B)] }
}
function play(ms: Match[], d: DominoState) {
  for (let i = ms.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ms[i], ms[j]] = [ms[j], ms[i]] } // ordem interna aleatória
  for (const m of ms) { const [h, a] = drawStone(d, m.id); m.hg = h; m.ag = a; m.stone = [Math.max(h, a), Math.min(h, a)] }
}
export function simulateRound(s: GameState): GameState {
  const g: GameState = structuredClone(s)
  if (g.phase === 'A-regular') { const a = g.serieA!; play(a.matches.filter(m => m.round === a.round && m.hg === undefined), a.domino); if (a.round < 28) a.round++; return g }
  const todo = g.matches.filter(m => m.round === g.round && m.hg === undefined); play(todo, g.domino)
  for (const m of todo) if (m.leg === 2) { const ms = g.matches.filter(x => x.group === m.group); if (agg(ms, m.home) === agg(ms, m.away)) { const p = shootout(); m.pens = { a: p.a, b: p.b } } }
  const tie = (k: string) => g.matches.filter(m => m.group === k)
  if (g.phase === 'B-grupos') {
    if (g.round < 5) { g.round++; return g }
    const st = (k: string) => standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak)
    const A = st('A'), B = st('B'); const q = [A[0], A[1], B[0], B[1]]
    g.camp = [...q].sort((x, y) => y.p - x.p || y.v - x.v || y.gd - x.gd || y.gf - x.gf || (g.tiebreak[y.id] - g.tiebreak[x.id])).map(r => r.id)
    g.matches.push(...makeTie('SF1', B[1].id, A[0].id, 6), ...makeTie('SF2', A[1].id, B[0].id, 6)); g.phase = 'B-semi'; g.round = 6
  } else if (g.phase === 'B-semi') {
    if (g.round === 6) { g.round = 7; return g }
    const w = [tieWinner(tie('SF1'))!, tieWinner(tie('SF2'))!]; const best = g.camp!.indexOf(w[0]) < g.camp!.indexOf(w[1])
    g.matches.push(...makeTie('F', best ? w[1] : w[0], best ? w[0] : w[1], 8)); g.phase = 'B-final'; g.round = 8
  } else if (g.phase === 'B-final') {
    if (g.round === 8) { g.round = 9; return g }
    g.bChampion = tieWinner(tie('F')); g.phase = 'A-regular'; g.serieA = buildA(); g.domino = newDomino() // estoque da Série B descartado
  }
  return g
}
export const save = (s: GameState) => localStorage.setItem(KEY, JSON.stringify(s))
export const load = (): GameState | null => { try { const r = localStorage.getItem(KEY); const s = r && JSON.parse(r); return s?.version === 1 ? s : null } catch { return null } }
export const reset = () => localStorage.removeItem(KEY)
export type Db = Record<number, GameState>
const DB = 'brasileirao-db'
export const loadDb = (): Db => { try { const r = localStorage.getItem(DB); if (r) return JSON.parse(r) } catch { /* ignora */ } const g = load() ?? newGame(); return { [g.season]: g } }
export const saveDb = (d: Db) => localStorage.setItem(DB, JSON.stringify(d))
export const resetDb = () => { reset(); localStorage.removeItem(DB) }
