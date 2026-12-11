import type { GameState } from '../types'
import { CLUBS, SERIE_B_2027, RELEGATED_2027 } from '../data/clubs'
import { serieBGroups, groupSchedule } from './scheduleEngine'
import { newDomino, drawStone } from './dominoEngine'
const KEY='brasileirao-save'
export function newGame(): GameState {
  const groups=serieBGroups(SERIE_B_2027,CLUBS,RELEGATED_2027)
  const tiebreak=Object.fromEntries(SERIE_B_2027.map(i=>[i,Math.random()]))
  return { version:1, season:2027, phase:'B-grupos', round:1, groups, tiebreak, domino:newDomino(),
    matches:[...groupSchedule('A',groups.A),...groupSchedule('B',groups.B)] }
}
export function simulateRound(s: GameState): GameState {
  const g: GameState = structuredClone(s)
  const todo=g.matches.filter(m=>m.round===g.round&&m.hg===undefined)
  for (let i=todo.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [todo[i],todo[j]]=[todo[j],todo[i]] } // ordem interna aleatória
  for (const m of todo) { const [h,a]=drawStone(g.domino,m.id); m.hg=h; m.ag=a; m.stone=[Math.max(h,a),Math.min(h,a)] }
  if (g.round<5) g.round++
  return g
}
export const save=(s:GameState)=>localStorage.setItem(KEY,JSON.stringify(s))
export const load=():GameState|null=>{ try { const r=localStorage.getItem(KEY); const s=r&&JSON.parse(r); return s?.version===1?s:null } catch { return null } }
export const reset=()=>localStorage.removeItem(KEY)
export type Db = Record<number, GameState>
const DB='brasileirao-db'
/** Base de dados de temporadas: uma entrada por ano (migra o save antigo). */
export const loadDb=():Db=>{ try { const r=localStorage.getItem(DB); if (r) return JSON.parse(r) } catch { /* ignora */ } const g=load()??newGame(); return {[g.season]:g} }
export const saveDb=(d:Db)=>localStorage.setItem(DB,JSON.stringify(d))
export const resetDb=()=>{ reset(); localStorage.removeItem(DB) }
