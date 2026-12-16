import type { Club, Match } from '../types'
/** Serpentina (A,B,B,A,A,B,B,A,A,B) + restrição: 2 rebaixados por grupo, com trocas mínimas. */
export function serieBGroups(ids: string[], clubs: Club[], relegated: string[]) {
  const sorted=[...ids].sort((x,y)=>clubs.find(c=>c.id===x)!.rank-clubs.find(c=>c.id===y)!.rank)
  const pat='ABBAABBAAB'; const g: Record<string,string[]> = {A:[],B:[]}
  sorted.forEach((id,i)=>g[pat[i]].push(id))
  const rel=(k:string)=>g[k].filter(i=>relegated.includes(i))
  while (rel('A').length!==rel('B').length) {
    const [big,small] = rel('A').length>rel('B').length ? ['A','B'] : ['B','A']
    const pos=(id:string)=>sorted.indexOf(id)
    let best: [string,string]|null=null, bd=1e9
    for (const r of rel(big)) for (const n of g[small].filter(i=>!relegated.includes(i))) { const d=Math.abs(pos(r)-pos(n)); if (d<bd) { bd=d; best=[r,n] } }
    const [r,n]=best!; g[big]=g[big].map(i=>i===r?n:i); g[small]=g[small].map(i=>i===n?r:i)
  }
  return g
}
/** Turno único de 5 clubes: 5 rodadas, 1 folga; mandos: cada clube recebe os 2 seguintes no ciclo (2 casa/2 fora). */
export function groupSchedule(group: string, ids: string[]): Match[] {
  const t: (string|null)[] = [...ids, null], n=t.length, out: Match[]=[]
  for (let r=0;r<n-1;r++) { for (let i=0;i<n/2;i++) { const a=t[i], b=t[n-1-i]; if (!a||!b) continue
      const ia=ids.indexOf(a), ib=ids.indexOf(b); const homeA=((ib-ia+5)%5)<=2 && ((ib-ia+5)%5)!==0 ? false : true
      // a recebe b se (ib-ia) mod 5 ∈ {1,2}
      const aHosts=[1,2].includes((ib-ia+5)%5)
      out.push({ id:`B-${group}-${r+1}-${a}-${b}`, round:r+1, group, home:aHosts?a:b, away:aHosts?b:a }); void homeA }
    t.splice(1,0,t.pop()!) }
  return out
}

/** Série A: intraconferência (rodadas 1-18, turno e returno) + interconferência (19-28). Mandos: 9/9 na intra, 5/5 na inter. */
export function serieASchedule(g: { A: string[]; B: string[] }): Match[] {
  const out: Match[] = []; const mk = (r: number, grp: string, h: string, a: string) => out.push({ id: `A-${r}-${h}-${a}`, round: r, group: grp, home: h, away: a })
  for (const k of ['A', 'B'] as const) { const t = [...g[k]], n = t.length
    for (let r = 0; r < n - 1; r++) { for (let i = 0; i < n / 2; i++) { const x = t[i], y = t[n - 1 - i], f = (r + i) % 2 === 1; mk(r + 1, 'C' + k, f ? y : x, f ? x : y); mk(r + n, 'C' + k, f ? x : y, f ? y : x) } t.splice(1, 0, t.pop()!) } }
  for (let r = 0; r < 10; r++) for (let i = 0; i < 10; i++) { const a = g.A[i], b = g.B[(i + r) % 10]; if (r % 2 === 0) mk(19 + r, 'INT', a, b); else mk(19 + r, 'INT', b, a) }
  return out
}

/** Hexagonal: turno único, 5 rodadas (35-39). 15º-17º: 3 casa/2 fora; 18º-20º: 2 casa/3 fora. `ids` em ordem de classificação. */
export function hexMatches(ids: string[]): Match[] {
  const t = [...ids], out: Match[] = []
  for (let r = 0; r < 5; r++) { for (let i = 0; i < 3; i++) { const x = t[i], y = t[5 - i], ix = ids.indexOf(x), iy = ids.indexOf(y), d = (iy - ix + 6) % 6
      const xh = d === 1 || d === 2 || (d === 3 && ix < iy); out.push({ id: `HEX-${r}-${x}-${y}`, round: 35 + r, group: 'HEX', home: xh ? x : y, away: xh ? y : x }) }
    t.splice(1, 0, t.pop()!) }
  return out
}
