import type { DominoState, GameState, Match, SerieA } from '../types'
import { CLUBS, SERIE_B_2027, RELEGATED_2027, SERIE_A_2027 } from '../data/clubs'
import { serieBGroups, groupSchedule, serieASchedule, hexMatches } from './scheduleEngine'
import { newDomino, drawStone } from './dominoEngine'
import { shootout } from './penaltyEngine'
import { standings } from './standingsEngine'
import { agg, makeTie, tieWinner } from './knockoutEngine'
const KEY = 'brasileirao-save'
const rk = (id: string) => CLUBS.find(c => c.id === id)!.rank
const rand = (ids: string[]) => Object.fromEntries(ids.map(i => [i, Math.random()]))
export function buildA(ids: string[] = SERIE_A_2027): SerieA {
  const sorted = [...ids].sort((x, y) => rk(x) - rk(y)); const groups: { A: string[]; B: string[] } = { A: [], B: [] }
  sorted.forEach((id, i) => groups[i % 4 === 0 || i % 4 === 3 ? 'A' : 'B'].push(id)) // serpentina A,B,B,A,A,B,B,A...
  return { groups, matches: serieASchedule(groups), round: 1, domino: newDomino(), tiebreak: rand(sorted) }
}
export function newGame(): GameState {
  const groups = serieBGroups(SERIE_B_2027, CLUBS, RELEGATED_2027)
  return { version: 1, season: 2027, phase: 'B-grupos', round: 1, groups, tiebreak: rand(SERIE_B_2027), domino: newDomino(),
    matches: [...groupSchedule('A', groups.A), ...groupSchedule('B', groups.B)], aIds: SERIE_A_2027, bIds: SERIE_B_2027, out: ['nautico', 'america-mg'] }
}
/** Aplica acessos/rebaixamentos e abre a temporada seguinte (Série B com 4 rebaixados + 4 remanescentes + 2 que retornam). */
export function nextSeason(s: GameState): GameState {
  const r = s.result!; const aIds = (s.aIds ?? SERIE_A_2027).filter(i => !r.relA.includes(i)).concat(r.promB)
  const bIds = [...r.relA, ...r.remB, ...(s.out ?? ['nautico', 'america-mg'])]; const groups = serieBGroups(bIds, CLUBS, r.relA)
  return { version: 1, season: s.season + 1, phase: 'B-grupos', round: 1, groups, tiebreak: rand(bIds), domino: newDomino(), aIds, bIds, out: r.relB,
    matches: [...groupSchedule('A', groups.A), ...groupSchedule('B', groups.B)] }
}
const REG = ['CA', 'CB', 'INT']
function finish(g: GameState) {
  const a = g.serieA!; const hx = standings(a.hex!, a.matches.filter(m => m.group === 'HEX'), a.tiebreak).map(r => r.id)
  const af = a.matches.filter(m => m.group === 'AF'); const champ = a.champion!
  const st = (k: string) => standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak).map(r => r.id); const A = st('A'), B = st('B')
  g.result = { champA: champ, viceA: af[0].home === champ ? af[0].away : af[0].home, champB: g.bChampion!, relA: hx.slice(2), promB: [...A.slice(0, 2), ...B.slice(0, 2)], relB: [A[4], B[4]], remB: [...A.slice(2, 4), ...B.slice(2, 4)] }
  g.phase = 'fim'
}
function stepA(g: GameState) {
  const a = g.serieA!, r = a.round; const todo = a.matches.filter(m => m.round === r && m.hg === undefined); play(todo, a.domino)
  for (const m of todo) if (m.leg === 2) { const ms = a.matches.filter(x => x.group === m.group); if (agg(ms, m.home) === agg(ms, m.away)) { const p = shootout(); m.pens = { a: p.a, b: p.b } } }
  const t = (k: string) => a.matches.filter(m => m.group === k)
  const pick = (x: string, y: string, grp: string, r1: number) => { const b = a.seeds!.indexOf(x) < a.seeds!.indexOf(y); a.matches.push(...makeTie(grp, b ? y : x, b ? x : y, r1)) }
  if (r === 28) { const s = standings([...a.groups.A, ...a.groups.B], a.matches.filter(m => REG.includes(m.group)), a.tiebreak).map(x => x.id); a.seeds = s
    const pairs = [[7, 0], [4, 3], [6, 1], [5, 2]]; pairs.forEach(([l, u], i) => a.matches.push(...makeTie('AQ' + (i + 1), s[l], s[u], 29))); g.phase = 'A-playoffs'; a.round = 29 }
  else if (r === 30) { pick(tieWinner(t('AQ1'))!, tieWinner(t('AQ2'))!, 'AS1', 31); pick(tieWinner(t('AQ3'))!, tieWinner(t('AQ4'))!, 'AS2', 31); a.round = 31 }
  else if (r === 32) { pick(tieWinner(t('AS1'))!, tieWinner(t('AS2'))!, 'AF', 33); a.round = 33 }
  else if (r === 34) { a.champion = tieWinner(t('AF')); a.hex = a.seeds!.slice(14); a.matches.push(...hexMatches(a.hex)); g.phase = 'A-hex'; a.round = 35 }
  else if (r === 39) finish(g)
  else a.round++
}
function play(ms: Match[], d: DominoState) {
  for (let i = ms.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ms[i], ms[j]] = [ms[j], ms[i]] } // ordem interna aleatória
  for (const m of ms) { const [h, a] = drawStone(d, m.id); m.hg = h; m.ag = a; m.stone = [Math.max(h, a), Math.min(h, a)] }
}
export function simulateRound(s: GameState): GameState {
  const g: GameState = structuredClone(s)
  if (g.phase.startsWith('A')) { stepA(g); return g }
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
    g.bChampion = tieWinner(tie('F')); g.phase = 'A-regular'; g.serieA = buildA(g.aIds); g.domino = newDomino() // estoque da Série B descartado
  }
  return g
}
export const save = (s: GameState) => localStorage.setItem(KEY, JSON.stringify(s))
export const load = (): GameState | null => { try { const r = localStorage.getItem(KEY); const s = r && JSON.parse(r); return s?.version === 1 ? s : null } catch { return null } }
export const reset = () => localStorage.removeItem(KEY)
export type Db = Record<number, GameState>
const DB = 'brasileirao-db'
export const loadDb = (): Db => { try { const r = localStorage.getItem(DB); if (r) return JSON.parse(r) } catch { /* ignora */ } const g = load() ?? newGame(); return { [g.season]: g } }
export const saveDb = (d: Db) => { try { localStorage.setItem(DB, JSON.stringify(d)) } catch { /* armazenamento indisponível */ } }
export const resetDb = () => { reset(); localStorage.removeItem(DB) }
