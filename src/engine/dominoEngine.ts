import type { DominoState, Stone } from '../types'
export const fullSet = (): Stone[] => { const s: Stone[] = []; for (let a=4;a>=0;a--) for (let b=a;b>=0;b--) s.push([a,b]); return s } // 15 pedras (maior×menor)
export const newDomino = (): DominoState => ({ stock: fullSet(), cycle: 1, history: [] })
/** Sorteia pedra do estoque; reinicia ciclo apenas quando o estoque zera. Orientação 50/50. */
export function drawStone(d: DominoState, matchId: string, rnd = Math.random): Stone {
  if (d.stock.length === 0) { d.stock = fullSet(); d.cycle++ }
  const [i] = [Math.floor(rnd()*d.stock.length)]
  const [hi, lo] = d.stock.splice(i,1)[0]
  d.history.push({ matchId, stone: [hi,lo], cycle: d.cycle })
  return rnd() < 0.5 ? [hi,lo] : [lo,hi]
}
