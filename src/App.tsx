import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, loadCloud, saveCloud } from './lib/supabase'
import Login from './components/common/Login'
import { Play, RotateCcw, ChevronLeft, ChevronRight, Trophy, History, Calendar } from 'lucide-react'
import { byId } from './data/clubs'
import Crest from './components/common/Crest'
import { standings } from './engine/standingsEngine'
import { loadDb, newGame, saveDb, simulateRound, resetDb } from './engine/gameEngine'
import type { Db } from './engine/gameEngine'
import type { GameState, Match } from './types'

type View = 'B-grupos' | 'B-semi' | 'B-final' | 'A' | 'hist'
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

function Game({ initialDb, onSave, user, onLogout }: { initialDb: Db; onSave?: (d: Db) => void; user?: string; onLogout?: () => void }) {
  const [db, setDb] = useState<Db>(initialDb)
  const years = Object.keys(db).map(Number).sort((a,b) => b-a)
  const current = years[0]
  const [year, setYear] = useState(current)
  const [view, setView] = useState<View>('B-grupos')
  const g = db[year]
  const [live, setLive] = useState<Live | null>(null)
  const [round, setRound] = useState(g.round)
  useEffect(() => { saveDb(db); onSave?.(db) }, [db])
  useEffect(() => setRound(db[year].round), [year])
  const done = g.matches.every(m => m.hg !== undefined)
  const editable = year === current
  useEffect(() => { if (!live) return; const t0 = Date.now()
    const id = setInterval(() => { const m = Math.floor((Date.now() - t0) / 5000 * 90)
      if (m >= 90) { clearInterval(id); setDb(d => ({ ...d, [year]: live.next })); setRound(Math.min(live.next.round, 5)); setLive(null) } else setLive(l => l && { ...l, m }) }, 100)
    return () => clearInterval(id) }, [live?.next])
  const sim = () => { const n = simulateRound(g); const goals: Live['goals'] = {}
    const mins = (k: number) => Array.from({ length: k }, () => 1 + Math.floor(Math.random() * 90))
    n.matches.forEach(m => { const o = g.matches.find(x => x.id === m.id)!; if (o.hg === undefined && m.hg !== undefined) goals[m.id] = { h: mins(m.hg), a: mins(m.ag!) } })
    setRound(g.round); setLive({ m: 0, goals, next: n }) }
  const nav = (v: View, label: string, icon?: JSX.Element) => <a className={view === v ? 'on' : ''} onClick={() => setView(v)}>{icon}{label}</a>
  const titles: Record<View,string> = { 'B-grupos':'Série B · Fase de grupos', 'B-semi':'Série B · Semifinais', 'B-final':'Série B · Final', A:'Série A', hist:'Histórico de jogos' }

  return <div className="app">
    <aside><h1>BRASILEIRÃO<br/>SIMULATOR</h1>
      <label className="ano">Temporada<select disabled={!!live} value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}{y === current ? ' (atual)' : ''}</option>)}</select></label>
      <nav><h6>Série B</h6>{nav('B-grupos','Fase de grupos',<Calendar size={13}/>)}{nav('B-semi','Semifinais',<Trophy size={13}/>)}{nav('B-final','Final',<Trophy size={13}/>)}
        <h6>Série A</h6>{nav('A','Temporada regular / Playoffs')}
        <h6>Arquivo</h6>{nav('hist','Histórico de jogos',<History size={13}/>)}</nav>{onLogout && <div className="user"><small>{user}</small><button className="ghost" onClick={onLogout}>Sair</button></div>}</aside>
    <main>
      <header><div><small>Temporada {year}{editable ? '' : ' · somente leitura'}</small><h2>{titles[view]}</h2></div>
        <div className="actions">{editable && view === 'B-grupos' && <button disabled={done || !!live} onClick={sim}><Play size={14}/> Simular rodada {Math.min(g.round,5)}</button>}
        <button className="ghost" onClick={() => { if (confirm('Reiniciar carreira? Todas as temporadas serão apagadas.')) { resetDb(); const n = newGame(); setDb({ [n.season]: n }); setYear(n.season) } }}><RotateCcw size={14}/></button></div></header>

      {view === 'B-grupos' && <div className="grid2"><div className="tabelas">
        {(['A','B'] as const).map(k => <section key={k}><h3>Grupo {k}</h3><table><colgroup><col className="c0"/><col/>{Array.from({length:8},(_,i)=><col key={i} className="cn"/>)}</colgroup><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>
          {standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak).map((r,i) => <tr key={r.id} className={i<2?'up':i===4?'down':''}><td>{i+1}</td><td><Crest id={r.id}/>{byId(r.id).name}</td><td><b>{r.p}</b></td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gd}</td></tr>)}
        </tbody></table></section>)}</div><Rodada g={g} round={round} setRound={setRound} live={live}/></div>}

      {(view === 'B-semi' || view === 'B-final' || view === 'A') && <section className="vazio">Esta fase ainda não foi implementada nesta versão{view !== 'A' ? ' e só abre após o fim da fase de grupos.' : '.'}</section>}

      {view === 'hist' && <section className="rodada">{[5,4,3,2,1].map(r => { const ms = g.matches.filter(m => m.round === r && m.hg !== undefined)
        return ms.length ? <div key={r}><h4>Série B · Fase de grupos · Rodada {r}</h4>{ms.map(m => <div key={m.id} className="jogo"><span className="h">{byId(m.home).name}<Crest id={m.home}/></span><b>{m.hg} x {m.ag}</b><span className="a"><Crest id={m.away}/>{byId(m.away).name}</span><em>{m.stone?.join('|')}</em></div>)}</div> : null })}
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
  if (!supabase) return <Game initialDb={initial!} />
  if (session === undefined) return <div className="login"><p>Carregando…</p></div>
  if (!session) return <Login />
  if (err) return <div className="login"><p className="msg">{err}</p><button onClick={() => setTick(t => t + 1)}>Tentar de novo</button></div>
  if (!initial) return <div className="login"><p>Carregando seus dados…</p></div>
  return <Game key={uid} initialDb={initial} onSave={onSave} user={session.user.email} onLogout={logout} />
}
