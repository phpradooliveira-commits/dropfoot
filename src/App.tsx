import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, envStatus, loadCloud, saveCloud } from './lib/supabase'
import Login from './components/common/Login'
import { Play, RotateCcw, ChevronLeft, ChevronRight, Trophy, History, Calendar, Menu } from 'lucide-react'
import { byId } from './data/clubs'
import Crest from './components/common/Crest'
import { standings } from './engine/standingsEngine'
import { loadDb, newGame, saveDb, simulateRound, resetDb, buildA, nextSeason } from './engine/gameEngine'
import { agg, tieWinner } from './engine/knockoutEngine'
import type { Db } from './engine/gameEngine'
import type { GameState, Match, SerieA } from './types'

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

function Tie({ title, ms, t, live }: { title: string; ms: Match[]; t: (string | undefined)[]; live?: Live | null }) {
  const running = !!live && ms.some(m => live.goals[m.id]); const w = running ? undefined : tieWinner(ms), p = running ? undefined : ms[1]?.pens
  const sc = (m: Match | undefined, id: string): number | undefined => { if (!m) return undefined; const lg = live?.goals[m.id]
    if (lg) { const h = lg.h.filter(x => x <= live!.m).length, a = lg.a.filter(x => x <= live!.m).length; return m.home === id ? h : a }
    return m.hg === undefined ? undefined : m.home === id ? m.hg : m.ag }
  return <div className="tie"><h6>{title}{running ? ` · ⏱ ${live!.m}'` : ''}</h6>{t.map((id, i) => <div key={i} className={`tr ${w && w === id ? 'win' : ''}`}>
    {id ? <><Crest id={id}/><span>{byId(id).name}</span><b>{sc(ms[0], id) ?? '-'}</b><b>{sc(ms[1], id) ?? '-'}</b><b className="ag">{sc(ms[1], id) !== undefined ? (sc(ms[0], id) ?? 0) + sc(ms[1], id)! : ''}</b><i>{p ? `(${(id === ms[1].home ? p.a : p.b).filter(Boolean).length})` : ''}</i></> : <><span/><span className="mut">A definir</span></>}</div>)}</div>
}
function Tab({ title, ids, ms, tb, up = 0, down = 99 }: { title: string; ids: string[]; ms: Match[]; tb: Record<string, number>; up?: number; down?: number }) {
  return <section><h3>{title}</h3><table><colgroup><col className="c0"/><col/>{Array.from({length:8},(_,i)=><col key={i} className="cn"/>)}</colgroup><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>
    {standings(ids, ms, tb).map((r, i) => <tr key={r.id} className={i < up ? 'up' : i >= down ? 'down' : ''}><td>{i+1}</td><td><Crest id={r.id}/>{byId(r.id).name}</td><td><b>{r.p}</b></td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gd}</td></tr>)}</tbody></table></section>
}
function Bracket({ g, live }: { g: GameState; live: Live | null }) {
  const st = (k: string) => standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak); const A = st('A'), B = st('B')
  const ties = (k: string) => g.matches.filter(m => m.group === k); const real = ties('SF1').length > 0
  const t = (k: string, p: string[]) => ties(k)[0] ? [ties(k)[0].home, ties(k)[0].away] : p
  const f = ties('F')
  return <>{!real && <p className="aviso">Projeção pela classificação atual dos grupos. Os confrontos definitivos saem após a 5ª rodada.</p>}
    <div className="bracket"><div className="col"><h4>Semifinais · ida e volta</h4><Tie live={live} title="Semifinal 1" ms={ties('SF1')} t={t('SF1', [B[1].id, A[0].id])}/><Tie live={live} title="Semifinal 2" ms={ties('SF2')} t={t('SF2', [A[1].id, B[0].id])}/></div>
    <div className="col"><h4>Final · ida e volta</h4><Tie live={live} title="Final" ms={f} t={f[0] ? [f[0].home, f[0].away] : [tieWinner(ties('SF1')), tieWinner(ties('SF2'))]}/></div>
    <div className="col"><h4>Campeão</h4><div className="tie">{g.bChampion ? <div className="tr win"><Crest id={g.bChampion} size={28}/><span>{byId(g.bChampion).name}</span></div> : <span className="mut">A definir</span>}</div></div></div></>
}
const aLabel = (r: number) => r <= 28 ? `Simular rodada ${r}/28` : r <= 34 ? `Simular ${r % 2 ? 'ida' : 'volta'} · ${r <= 30 ? 'quartas' : r <= 32 ? 'semifinais' : 'final'}` : `Simular rodada ${r - 34}/5 · hexagonal`
function Playoffs({ a, reg, live }: { a: SerieA; reg: Match[]; live: Live | null }) {
  const gs = a.seeds ?? standings([...a.groups.A, ...a.groups.B], reg, a.tiebreak).map(r => r.id)
  const ty = (k: string) => a.matches.filter(m => m.group === k), w = (k: string) => tieWinner(ty(k))
  const t = (k: string, fb: (string | undefined)[]) => ty(k)[0] ? [ty(k)[0].home, ty(k)[0].away] : fb, q = (x: number, y: number) => [gs[x-1], gs[y-1]]
  return <>{!a.seeds && <p className="aviso">Projeção pela classificação geral atual. Quartas, semifinais e final em ida e volta; empate no agregado vai aos pênaltis.</p>}
    <div className="bracket"><div className="col"><h4>Quartas de final</h4><Tie live={live} title="1º × 8º" ms={ty('AQ1')} t={t('AQ1', q(1,8))}/><Tie live={live} title="4º × 5º" ms={ty('AQ2')} t={t('AQ2', q(4,5))}/><Tie live={live} title="2º × 7º" ms={ty('AQ3')} t={t('AQ3', q(2,7))}/><Tie live={live} title="3º × 6º" ms={ty('AQ4')} t={t('AQ4', q(3,6))}/></div>
    <div className="col"><h4>Semifinais</h4><Tie live={live} title="Semifinal 1" ms={ty('AS1')} t={t('AS1', [w('AQ1'), w('AQ2')])}/><Tie live={live} title="Semifinal 2" ms={ty('AS2')} t={t('AS2', [w('AQ3'), w('AQ4')])}/></div>
    <div className="col"><h4>Final</h4><Tie live={live} title="Final" ms={ty('AF')} t={t('AF', [w('AS1'), w('AS2')])}/>{a.champion && <div className="tie"><h6>Campeão</h6><div className="tr win"><Crest id={a.champion} size={28}/><span>{byId(a.champion).name}</span></div></div>}</div></div></>
}

function Game({ initialDb, onSave, user, onLogout }: { initialDb: Db; onSave?: (d: Db) => void; user?: string; onLogout?: () => void }) {
  const [db, setDb] = useState<Db>(initialDb)
  const years = Object.keys(db).map(Number).sort((a,b) => b-a)
  const current = years[0]
  const [year, setYear] = useState(current)
  const [view, setView] = useState<View>('B-grupos'); const [open, setOpen] = useState(false)
  const g = db[year]
  const [live, setLive] = useState<Live | null>(null)
  const A = useMemo(() => g.serieA ?? buildA(g.aIds), [g.serieA, g.aIds]); const reg = A.matches.filter(m => ['CA', 'CB', 'INT'].includes(m.group)); const [aRound, setARound] = useState(g.serieA?.round ?? 1)
  const [round, setRound] = useState(g.round)
  useEffect(() => { saveDb(db); onSave?.(db) }, [db])
  useEffect(() => { setRound(Math.min(db[year].round, 5)); setARound(Math.min(db[year].serieA?.round ?? 1, 28)) }, [year])
  const done = g.phase === 'fim'
  const next = () => { const n = nextSeason(g); setDb({ ...db, [n.season]: n }); setYear(n.season); setView('B-grupos') }
  const editable = year === current
  useEffect(() => { if (!live) return; const t0 = Date.now()
    const id = setInterval(() => { const m = Math.floor((Date.now() - t0) / 5000 * 90)
      if (m >= 90) { clearInterval(id); setDb(d => ({ ...d, [year]: live.next })); setRound(Math.min(live.next.round, 5)); setARound(Math.min(live.next.serieA?.round ?? 1, 28)); setLive(null) } else setLive(l => l && { ...l, m }) }, 100)
    return () => clearInterval(id) }, [live?.next])
  const sim = () => { const n = simulateRound(g); const goals: Live['goals'] = {}
    const mins = (k: number) => Array.from({ length: k }, () => 1 + Math.floor(Math.random() * 90))
    const was = new Map([...g.matches, ...(g.serieA?.matches ?? [])].map(m => [m.id, m.hg !== undefined]))
    ;[...n.matches, ...(n.serieA?.matches ?? [])].forEach(m => { if (!was.get(m.id) && m.hg !== undefined) goals[m.id] = { h: mins(m.hg), a: mins(m.ag!) } })
    setRound(Math.min(g.round, 5)); setARound(Math.min(g.serieA?.round ?? 1, 28))
    setView(g.phase === 'B-grupos' ? 'B-grupos' : g.phase === 'B-semi' ? 'B-semi' : g.phase === 'B-final' ? 'B-final' : g.phase === 'A-regular' ? 'A-cal' : g.phase === 'A-playoffs' ? 'A-po' : 'A-hex') // abre a aba da fase para ver o cronômetro
    setLive({ m: 0, goals, next: n }) }
  const nav = (v: View, label: string, icon?: JSX.Element) => <a className={view === v ? 'on' : ''} onClick={() => { setView(v); setOpen(false) }}>{icon}{label}</a>
  const titles: Record<View,string> = { 'B-grupos':'Série B · Fase de grupos', 'B-semi':'Série B · Semifinais', 'B-final':'Série B · Final', 'A-geral':'Série A · Classificação geral', 'A-ca':'Série A · Conferência A', 'A-cb':'Série A · Conferência B', 'A-cal':'Série A · Calendário', 'A-po':'Série A · Playoffs', 'A-hex':'Série A · Hexagonal', hist:'Histórico de jogos' }
  const label = g.phase === 'B-grupos' ? `Simular rodada ${g.round}/5` : g.phase === 'B-semi' ? `Simular ${g.round === 6 ? 'ida' : 'volta'} · semifinais` : g.phase === 'B-final' ? `Simular ${g.round === 8 ? 'ida' : 'volta'} · final` : aLabel(g.serieA!.round)

  return <div className="app">
    {open && <div className="scrim" onClick={() => setOpen(false)}/>}
    <aside className={open ? 'open' : ''}><h1>BRASILEIRÃO<br/>SIMULATOR</h1>
      <label className="ano">Temporada<select disabled={!!live} value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}{y === current ? ' (atual)' : ''}</option>)}</select></label>
      <nav><h6>Série B</h6>{nav('B-grupos','Fase de grupos',<Calendar size={13}/>)}{nav('B-semi','Semifinais',<Trophy size={13}/>)}{nav('B-final','Final',<Trophy size={13}/>)}
        <h6>Série A</h6>{nav('A-geral','Classificação geral')}{nav('A-ca','Conferência A')}{nav('A-cb','Conferência B')}{nav('A-cal','Calendário')}{nav('A-po','Playoffs')}{nav('A-hex','Hexagonal')}
        <h6>Arquivo</h6>{nav('hist','Histórico de jogos',<History size={13}/>)}</nav>{onLogout && <div className="user"><small>{user}</small><button className="ghost" onClick={onLogout}>Sair</button></div>}</aside>
    <main>
      <header><button className="ghost burger" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={16}/></button><div><small>Temporada {year}{editable ? '' : ' · somente leitura'}</small><h2>{titles[view]}</h2></div>
        <div className="actions">{editable && (done ? <button onClick={next}><Play size={14}/> Iniciar temporada {g.season + 1}</button> : <button disabled={!!live} onClick={sim}><Play size={14}/> {label}</button>)}
        <button className="ghost" onClick={() => { if (confirm('Reiniciar carreira? Todas as temporadas serão apagadas.')) { resetDb(); const n = newGame(); setDb({ [n.season]: n }); setYear(n.season) } }}><RotateCcw size={14}/></button></div></header>

      {view === 'B-grupos' && <div className="grid2"><div className="tabelas">
        {(['A','B'] as const).map(k => <section key={k}><h3>Grupo {k}</h3><table><colgroup><col className="c0"/><col/>{Array.from({length:8},(_,i)=><col key={i} className="cn"/>)}</colgroup><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>
          {standings(g.groups[k], g.matches.filter(m => m.group === k), g.tiebreak).map((r,i) => <tr key={r.id} className={i<2?'up':i===4?'down':''}><td>{i+1}</td><td><Crest id={r.id}/>{byId(r.id).name}</td><td><b>{r.p}</b></td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gd}</td></tr>)}
        </tbody></table></section>)}</div><Rodada g={g} round={round} setRound={setRound} live={live}/></div>}

      {g.phase === 'fim' && g.result && <section className="fim"><b>🏆 {byId(g.result.champA).name}</b> é o campeão da Série A (vice: {byId(g.result.viceA).name}). Série B: {byId(g.result.champB).name}.<br/>Rebaixados da A: {g.result.relA.map(i => byId(i).name).join(', ')}. Acessos à A: {g.result.promB.map(i => byId(i).name).join(', ')}. Rebaixados da B (1 ano fora): {g.result.relB.map(i => byId(i).name).join(', ')}.</section>}
      {(view === 'B-semi' || view === 'B-final') && <Bracket g={g} live={live}/>}
      {view.startsWith('A-') && g.phase.startsWith('B') && <p className="aviso">Pré-visualização: a Série A começa depois da final da Série B.</p>}
      {view === 'A-geral' && <Tab title="Classificação geral · 20 clubes" ids={[...A.groups.A, ...A.groups.B]} ms={reg} tb={A.tiebreak} up={8} down={14}/>}
      {view === 'A-ca' && <Tab title="Conferência A (jogos intraconferência)" ids={A.groups.A} ms={A.matches.filter(m => m.group === 'CA')} tb={A.tiebreak}/>}
      {view === 'A-cb' && <Tab title="Conferência B (jogos intraconferência)" ids={A.groups.B} ms={A.matches.filter(m => m.group === 'CB')} tb={A.tiebreak}/>}
      {view === 'A-cal' && <section className="rodada"><div className="rh"><button className="ghost" disabled={aRound<=1} onClick={() => setARound(aRound-1)}><ChevronLeft size={14}/></button><h3>Rodada {aRound}/28 · {aRound <= 18 ? 'Intraconferência' : 'Interconferência'}{live && aRound === A.round && g.phase.startsWith('A') ? ` · ⏱ ${live.m}'` : ''}</h3><button className="ghost" disabled={aRound>=28} onClick={() => setARound(aRound+1)}><ChevronRight size={14}/></button></div>
        {A.matches.filter(m => m.round === aRound).map(m => <Row key={m.id} m={m} live={aRound === A.round ? live : null}/>)}</section>}
      {view === 'A-po' && <Playoffs a={A} reg={reg} live={live}/>}
      {view === 'A-hex' && (A.hex ? <><Tab title="Hexagonal do rebaixamento · pontuação zerada" ids={A.hex} ms={A.matches.filter(m => m.group === 'HEX')} tb={A.tiebreak} up={2} down={2}/>
        <section className="rodada">{[1,2,3,4,5].map(r => <div key={r}><h5>Rodada {r}</h5>{A.matches.filter(m => m.round === 34 + r).map(m => <Row key={m.id} m={m} live={A.round === 34 + r ? live : null}/>)}</div>)}</section></>
        : <section className="vazio">O hexagonal começa depois dos playoffs, com os clubes do 15º ao 20º da temporada regular.</section>)}

      {view === 'hist' && <><section><h3>Campeões por temporada</h3>{years.filter(y => db[y].result).map(y => { const r = db[y].result!; return <div className="jogo" key={y}><span className="h">{y} · Série A: {byId(r.champA).name} (vice {byId(r.viceA).name})</span><b/><span className="a">Série B: {byId(r.champB).name}</span></div> })}{!years.some(y => db[y].result) && <p className="folga">Nenhuma temporada concluída ainda.</p>}</section><section className="rodada">{[9,8,7,6,5,4,3,2,1].map(r => { const ms = g.matches.filter(m => m.round === r && m.hg !== undefined)
        return ms.length ? <div key={r}><h4>Série B · Rodada {r}</h4>{ms.map(m => <div key={m.id} className="jogo"><span className="h">{byId(m.home).name}<Crest id={m.home}/></span><b>{m.hg} x {m.ag}</b><span className="a"><Crest id={m.away}/>{byId(m.away).name}</span><em>{m.stone?.join('|')}</em></div>)}</div> : null })}
        {!g.matches.some(m => m.hg !== undefined) && <p className="folga">Nenhum jogo disputado em {year}.</p>}</section></>}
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
  if (!supabase) return <><Game initialDb={initial!} /><div className="modo-local" hidden={!!import.meta.env.VITE_LOCAL_ONLY}>Modo local (sem login). Não encontrei no arquivo .env: {!envStatus.url && 'VITE_SUPABASE_URL '}{!envStatus.key && 'VITE_SUPABASE_ANON_KEY '}— crie o .env ao lado do package.json e reinicie o npm run dev.</div></>
  if (session === undefined) return <div className="login"><p>Carregando…</p></div>
  if (!session) return <Login />
  if (err) return <div className="login"><p className="msg">{err}</p><button onClick={() => setTick(t => t + 1)}>Tentar de novo</button></div>
  if (!initial) return <div className="login"><p>Carregando seus dados…</p></div>
  return <Game key={uid} initialDb={initial} onSave={onSave} user={session.user.email} onLogout={logout} />
}
