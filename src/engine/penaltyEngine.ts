export interface Shootout { a: boolean[]; b: boolean[]; goalsA: number; goalsB: number; winner: 'a'|'b' }
export function shootout(pConv = 0.75, rnd = Math.random): Shootout {
  const a: boolean[] = [], b: boolean[] = []
  const sa = () => a.filter(Boolean).length, sb = () => b.filter(Boolean).length
  for (let r = 1; r <= 10; r++) {
    const forced = r === 10 && sa() === sb()
    const aWins = rnd() < 0.5
    a.push(forced ? aWins : rnd() < pConv)
    if (r <= 5 && sa() > sb() + (5 - b.length)) break
    b.push(forced ? !aWins : rnd() < pConv)
    if (r <= 5) { if (sa() > sb() + (5 - r) || sb() > sa() + (5 - r)) break }
    else if (sa() !== sb()) break
  }
  const winner = sa() > sb() ? 'a' : 'b'
  return { a, b, goalsA: sa(), goalsB: sb(), winner }
}
