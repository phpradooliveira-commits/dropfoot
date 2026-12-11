import type { Match, Row } from '../types'
type Tb = Record<string, number>
const blank = (id:string): Row => ({id,p:0,j:0,v:0,e:0,d:0,gf:0,ga:0,gd:0})
export function table(ids: string[], ms: Match[]): Row[] {
  const m = new Map(ids.map(i=>[i,blank(i)]))
  for (const x of ms) { if (x.hg===undefined||!m.has(x.home)||!m.has(x.away)) continue
    const h=m.get(x.home)!, a=m.get(x.away)!
    h.j++; a.j++; h.gf+=x.hg; h.ga+=x.ag!; a.gf+=x.ag!; a.ga+=x.hg
    if (x.hg>x.ag!) { h.v++; a.d++; h.p+=3 } else if (x.hg<x.ag!) { a.v++; h.d++; a.p+=3 } else { h.e++; a.e++; h.p++; a.p++ } }
  const rows=[...m.values()]; rows.forEach(r=>r.gd=r.gf-r.ga); return rows
}
/** Desempate: confronto direto (2 clubes: agregado/placar; 3+: minitabela de saldo, configurável), vitórias, saldo, GP, menos derrotas, menos GC, sorteio persistido. */
export function standings(ids: string[], ms: Match[], tb: Tb, opts = { miniTable: true }): Row[] {
  const rows = table(ids, ms)
  const h2h = (grp: Row[]) => { const g=new Set(grp.map(r=>r.id)); const sub=table([...g], ms.filter(x=>g.has(x.home)&&g.has(x.away))); return new Map(sub.map(r=>[r.id,r.gd])) }
  const key = (r:Row)=>r.p
  rows.sort((x,y)=>key(y)-key(x))
  const out: Row[] = []
  for (let i=0;i<rows.length;) { let j=i; while (j<rows.length&&rows[j].p===rows[i].p) j++
    const grp=rows.slice(i,j)
    if (grp.length>1) { const d = opts.miniTable||grp.length===2 ? h2h(grp) : new Map<string,number>()
      grp.sort((x,y)=> (d.get(y.id)??0)-(d.get(x.id)??0) || y.v-x.v || y.gd-x.gd || y.gf-x.gf || x.d-y.d || x.ga-y.ga || (tb[y.id]??0)-(tb[x.id]??0)) }
    out.push(...grp); i=j }
  return out
}
