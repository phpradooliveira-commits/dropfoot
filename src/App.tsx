import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, envStatus, loadCloud, saveCloud } from './lib/supabase'
import Login from './components/common/Login'
import { Play, RotateCcw, ChevronLeft, ChevronRight, Trophy, History, Calendar, Menu } from 'lucide-react'
import { byId } from './data/clubs'
import Crest from './components/common/Crest'
import { standings } from './engine/standingsEngine'
import { loadDb, newGame, saveDb, simulateRound, resetDb, buildA } from './engine/gameEngine'
import { agg, tieWinner } from './engine/knockoutEngine'
import type { Db } from './engine/gameEngine'
import type { GameState, Match } from './types'

type View = 'B-grupos' | 'B-semi' | 'B-final' | 'A-geral' | 'A-ca' | 'A-cb' | 'A-cal' | 'A-po' | 'A-hex' | 'hist'
type Live = { m: number; goals: Record<string, { h: number[]; a: number[] }>; next: GameState }
const Row = ({ m, live }: { m: Match; live: Live | null }) => { const lg = live?.goals[m.id]
  const sc = lg ? `${lg.h.filter(x => x <= live!.m).length} x ${lg.a.filter(x => x <= live!.m).length}` : m.hg === undefined ? 'x' : `${m.hg} x ${m.ag}`
  return <div className="jogo"><span className="h">{byId(m.home).name}<Crest id={m.home}/></span><b>{sc}</b><span className="a"><Crest id={m.away}/>{byId(m.away).name}</span></div> }

function Rodada({ g, round, setRound, live }: { g: GameState; round: number; setRound: (n: number) => void; live: Live | null }) {
  return <section className="rodada"><div className="rh"><button className="ghost" disabled={round<=1} onClick={() => setRound(round-1)}><ChevronLeft size={14}/></button>
    <h3>Jogos da rodada {round}{live && round === g.round ? ` · ⏱ ${live.m}'` : ''}</h3><button className="ghost" disabled={round>=5} onClick={() => setRound(round+1)}><ChevronRight size={14}/></button></div>
    <h4>Série B · Fase de grupos</h4>
    {(['A','B'] as const).map(k => { const ms = g.matches.filter(m => m.group === k && m.round === round); const rest = g.groups[k].find(i => !ms.some(m => m.home === i || m.away === i))
      return <div key={k}><h5>Grupo {k}</h5>{ms.map(m => <Row key={m.id} m={m} live={round === g.round ? live : null}/>)}{rest && <div className="folga">Folga: {byId(rest).name}</div>}</div> })}
  </section>
}

const goals = (m: Match | undefined, t: string) => !m || m.hg === undefined ? '-' : m.home === t ? m.hg : m.ag
function Tie({ title, ms, t }: { title: string; ms: Match[]; t: (string | undefined)[] }) {
  const w = tieWinner(ms), p = ms[1]?.pens
  return <div className="tie"><h6>{title}</h6>{t.map((id, i) => <div key={i} className={`tr ${w && w === id ? 'win' : ''}`}>
    {id ? <><Crest id={id}/><span>{byId(id).name}</span><b>{goals(ms[0], id)}</b><b>{goals(ms[1], id)}</b><b className="ag">{ms[1]?.hg !== undefined ? agg(ms, id) : ''}</b><i>{p ? `(${(id === ms[1].home ? p.a : p.b).filter(Boolean).length})` : ''}</i></> : <><span/><span className="mut">A definir</span></>}</div>)}</div>
}
function Tab({ title, ids, ms, tb, up = 0, down = 99 }: { title: string; ids: string[]; ms: Match[]; tb: Record<string, number>; up?: number; down?: number }) {
  return <section><h3>{title}</h3><table><colgroup><col className="c0"/><col/>{Array.from({length:8},(_,i)=><col key={i} className="cn"/>)}</colgroup><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>
    {standings(ids, ms, tb).map((r, i) => <tr key={r.id} className={i < up ? 'up' : i >= down ? 'down' : ''}><td>{i+1}</td><td><Crest id={r.id}/>{byId(r.id).name}</td><td><b>{r.p}</b></td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gd}</td></tr>)}</tbody></table></section>
}
function Bracket({ g }: { g: GameState }) {
  const st = (k: string) => standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak); const A = st('A'), B = st('B')
  const ties = (k: string) => g.matches.filter(m => m.group === k); const real = ties('SF1').length > 0
  const t = (k: string, p: string[]) => ties(k)[0] ? [ties(k)[0].home, ties(k)[0].away] : p
  const f = ties('F')
  return <>{!real && <p className="aviso">Projeção pela classificação atual dos grupos. Os confrontos definitivos saem após a 5ª rodada.</p>}
    <div className="bracket"><div className="col"><h4>Semifinais · ida e volta</h4><Tie title="Semifinal 1" ms={ties('SF1')} t={t('SF1', [B[1].id, A[0].id])}/><Tie title="Semifinal 2" ms={ties('SF2')} t={t('SF2', [A[1].id, B[0].id])}/></div>
    <div className="col"><h4>Final · ida e volta</h4><Tie title="Final" ms={f} t={f[0] ? [f[0].home, f[0].away] : [tieWinner(ties('SF1')), tieWinner(ties('SF2'))]}/></div>
    <div className="col"><h4>Campeão</h4><div className="tie">{g.bChampion ? <div className="tr win"><Crest id={g.bChampion} size={28}/><span>{byId(g.bChampion).name}</span></div> : <span className="mut">A definir</span>}</div></div></div></>
}
function Playoffs({ ids, ms, tb }: { ids: string[]; ms: Match[]; tb: Record<string, number> }) {
  const gs = standings(ids, ms, tb).map(r => r.id); const q = (a: number, b: number) => [gs[a-1], gs[b-1]]; const n: undefined[] = [undefined, undefined]
  return <><p className="aviso">Projeção pela classificação geral atual. Quartas, semifinais e final em ida e volta; empate no agregado vai aos pênaltis.</p>
    <div className="bracket"><div className="col"><h4>Quartas de final</h4><Tie title="1º × 8º" ms={[]} t={q(1,8)}/><Tie title="4º × 5º" ms={[]} t={q(4,5)}/><Tie title="2º × 7º" ms={[]} t={q(2,7)}/><Tie title="3º × 6º" ms={[]} t={q(3,6)}/></div>
    <div className="col"><h4>Semifinais</h4><Tie title="Semifinal 1" ms={[]} t={n}/><Tie title="Semifinal 2" ms={[]} t={n}/></div><div className="col"><h4>Final</h4><Tie title="Final" ms={[]} t={n}/></div></div></>
}

function Game({ initialDb, onSave, user, onLogout }: { initialDb: Db; onSave?: (d: Db) => void; user?: string; onLogout?: () => void }) {
  const [db, setDb] = useState<Db>(initialDb)
  const years = Object.keys(db).map(Number).sort((a,b) => b-a)
  const current = years[0]
  const [year, setYear] = useState(current)
  const [view, setView] = useState<View>('B-grupos'); const [open, setOpen] = useState(false)
  const g = db[year]
  const [live, setLive] = useState<Live | null>(null)
  const A = useMemo(() => g.serieA ?? buildA(), [g.serieA]); const [aRound, setARound] = useState(g.serieA?.round ?? 1)
  const [round, setRound] = useState(g.round)
  useEffect(() => { saveDb(db); onSave?.(db) }, [db])
  useEffect(() => setRound(Math.min(db[year].round, 5)), [year])
  const done = g.phase === 'A-regular' && g.serieA!.matches.every(m => m.hg !== undefined)
  const editable = year === current
  useEffect(() => { if (!live) return; const t0 = Date.now()
    const id = setInterval(() => { const m = Math.floor((Date.now() - t0) / 5000 * 90)
      if (m >= 90) { clearInterval(id); setDb(d => ({ ...d, [year]: live.next })); setRound(Math.min(live.next.round, 5)); setARound(live.next.serieA?.round ?? 1); setLive(null) } else setLive(l => l && { ...l, m }) }, 100)
    return () => clearInterval(id) }, [live?.next])
  const sim = () => { const n = simulateRound(g); const goals: Live['goals'] = {}
    const mins = (k: number) => Array.from({ length: k }, () => 1 + Math.floor(Math.random() * 90))
    const was = new Map([...g.matches, ...(g.serieA?.matches ?? [])].map(m => [m.id, m.hg !== undefined]))
    ;[...n.matches, ...(n.serieA?.matches ?? [])].forEach(m => { if (!was.get(m.id) && m.hg !== undefined) goals[m.id] = { h: mins(m.hg), a: mins(m.ag!) } })
    setRound(Math.min(g.round, 5)); setARound(g.serieA?.round ?? 1); setLive({ m: 0, goals, next: n }) }
  const nav = (v: View, label: string, icon?: JSX.Element) => <a className={view === v ? 'on' : ''} onClick={() => { setView(v); setOpen(false) }}>{icon}{label}</a>
  const titles: Record<View,string> = { 'B-grupos':'Série B · Fase de grupos', 'B-semi':'Série B · Semifinais', 'B-final':'Série B · Final', 'A-geral':'Série A · Classificação geral', 'A-ca':'Série A · Conferência A', 'A-cb':'Série A · Conferência B', 'A-cal':'Série A · Calendário', 'A-po':'Série A · Playoffs', 'A-hex':'Série A · Hexagonal', hist:'Histórico de jogos' }
  const label = g.phase === 'B-grupos' ? `Simular rodada ${g.round}/5` : g.phase === 'B-semi' ? `Simular ${g.round === 6 ? 'ida' : 'volta'} · semifinais` : g.phase === 'B-final' ? `Simular ${g.round === 8 ? 'ida' : 'volta'} · final` : `Simular rodada ${g.serieA!.round}/28`

  return <div className="app">
    {open && <div className="scrim" onClick={() => setOpen(false)}/>}
    <aside className={open ? 'open' : ''}><h1>BRASILEIRÃO<br/>SIMULATOR</h1>
      <label className="ano">Temporada<select disabled={!!live} value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}{y === current ? ' (atual)' : ''}</option>)}</select></label>
      <nav><h6>Série B</h6>{nav('B-grupos','Fase de grupos',<Calendar size={13}/>)}{nav('B-semi','Semifinais',<Trophy size={13}/>)}{nav('B-final','Final',<Trophy size={13}/>)}
        <h6>Série A</h6>{nav('A-geral','Classificação geral')}{nav('A-ca','Conferência A')}{nav('A-cb','Conferência B')}{nav('A-cal','Calendário')}{nav('A-po','Playoffs')}{nav('A-hex','Hexagonal')}
        <h6>Arquivo</h6>{nav('hist','Histórico de jogos',<History size={13}/>)}</nav>{onLogout && <div className="user"><small>{user}</small><button className="ghost" onClick={onLogout}>Sair</button></div>}</aside>
    <main>
      <header><button className="ghost burger" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={16}/></button><div><small>Temporada {year}{editable ? '' : ' · somente leitura'}</small><h2>{titles[view]}</h2></div>
        <div className="actions">{editable && <button disabled={done || !!live} onClick={sim}><Play size={14}/> {label}</button>}
        <button className="ghost" onClick={() => { if (confirm('Reiniciar carreira? Todas as temporadas serão apagadas.')) { resetDb(); const n = newGame(); setDb({ [n.season]: n }); setYear(n.season) } }}><RotateCcw size={14}/></button></div></header>

      {view === 'B-grupos' && <div className="grid2"><div className="tabelas">
        {(['A','B'] as const).map(k => <section key={k}><h3>Grupo {k}</h3><table><colgroup><col className="c0"/><col/>{Array.from({length:8},(_,i)=><col key={i} className="cn"/>)}</colgroup><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>
          {standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak).map((r,i) => <tr key={r.id} className={i<2?'up':i===4?'down':''}><td>{i+1}</td><td><Crest id={r.id}/>{byId(r.id).name}</td><td><b>{r.p}</b></td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gd}</td></tr>)}
        </tbody></table></section>)}</div><Rodada g={g} round={round} setRound={setRound} live={live}/></div>}

      {(view === 'B-semi' || view === 'B-final') && <Bracket g={g}/>}
      {view.startsWith('A-') && g.phase !== 'A-regular' && <p className="aviso">Pré-visualização: a Série A começa depois da final da Série B.</p>}
      {view === 'A-geral' && <Tab title="Classificação geral · 20 clubes" ids={[...A.groups.A, ...A.groups.B]} ms={A.matches} tb={A.tiebreak} up={8} down={14}/>}
      {view === 'A-ca' && <Tab title="Conferência A (jogos intraconferência)" ids={A.groups.A} ms={A.matches.filter(m => m.group === 'CA')} tb={A.tiebreak}/>}
      {view === 'A-cb' && <Tab title="Conferência B (jogos intraconferência)" ids={A.groups.B} ms={A.matches.filter(m => m.group === 'CB')} tb={A.tiebreak}/>}
      {view === 'A-cal' && <section className="rodada"><div className="rh"><button className="ghost" disabled={aRound<=1} onClick={() => setARound(aRound-1)}><ChevronLeft size={14}/></button><h3>Rodada {aRound}/28 · {aRound <= 18 ? 'Intraconferência' : 'Interconferência'}{live && aRound === A.round && g.phase === 'A-regular' ? ` · ⏱ ${live.m}'` : ''}</h3><button className="ghost" disabled={aRound>=28} onClick={() => setARound(aRound+1)}><ChevronRight size={14}/></button></div>
        {A.matches.filter(m => m.round === aRound).map(m => <Row key={m.id} m={m} live={aRound === A.round ? live : null}/>)}</section>}
      {view === 'A-po' && <Playoffs ids={[...A.groups.A, ...A.groups.B]} ms={A.matches} tb={A.tiebreak}/>}
      {view === 'A-hex' && <section className="vazio">Hexagonal do rebaixamento: ainda não implementado.</section>}

      {view === 'hist' && <section className="rodada">{[9,8,7,6,5,4,3,2,1].map(r => { const ms = g.matches.filter(m => m.round === r && m.hg !== undefined)
        return ms.length ? <div key={r}><h4>Série B · Rodada {r}</h4>{ms.map(m => <div key={m.id} className="jogo"><span className="h">{byId(m.home).name}<Crest id={m.home}/></span><b>{m.hg} x {m.ag}</b><span className="a"><Crest id={m.away}/>{byId(m.away).name}</span><em>{m.stone?.join('|')}</em></div>)}</div> : null })}
        {!g.matches.some(m => m.hg !== undefined) && <p className="folga">Nenhum jogo disputado em {year}.</p>}</section>}
    </main></div>
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [initial, setInitial] = useState<Db | null>(() => (supabase ? null : loadDb()))
  const [err, setErr] = useState(''); const [tick, setTick] = useState(0)
  const timer = useRef<number>(); const last = useRef<Db | null>(null)
  const uid = session?.user.id
  useEffect(() => { if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s)); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => { if (!supabase || !uid) { if (supabase) setInitial(null); return }
    let off = false; setErr('')
    loadCloud(uid).then(c => { if (!off) setInitial(c ?? loadDb()) }).catch(() => { if (!off) setErr('Não foi possível carregar seus dados.') })
    return () => { off = true } }, [uid, tick])
  const onSave = (d: Db) => { last.current = d; if (!uid) return; clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { saveCloud(uid, d).catch(console.error); timer.current = undefined }, 800) }
  const logout = async () => { if (timer.current && uid && last.current) { clearTimeout(timer.current); await saveCloud(uid, last.current).catch(console.error) }
    await supabase!.auth.signOut(); localStorage.removeItem('brasileirao-db'); localStorage.removeItem('brasileirao-save'); setInitial(null) }
  if (!supabase) return <><Game initialDb={initial!} /><div className="modo-local">Modo local (sem login). Não encontrei no arquivo .env: {!envStatus.url && 'VITE_SUPABASE_URL '}{!envStatus.key && 'VITE_SUPABASE_ANON_KEY '}— crie o .env ao lado do package.json e reinicie o npm run dev.</div></>
  if (session === undefined) return <div className="login"><p>Carregando…</p></div>
  if (!session) return <Login />
  if (err) return <div className="login"><p className="msg">{err}</p><button onClick={() => setTick(t => t + 1)}>Tentar de novo</button></div>
  if (!initial) return <div className="login"><p>Carregando seus dados…</p></div>
  return <Game key={uid} initialDb={initial} onSave={onSave} user={session.user.email} onLogout={logout} />
}
