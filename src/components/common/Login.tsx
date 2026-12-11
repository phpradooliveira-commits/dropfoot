import { useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Login() {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [mode, setMode] = useState<'in' | 'up'>('in')
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg('')
    const r = mode === 'in' ? await supabase!.auth.signInWithPassword({ email, password: pw }) : await supabase!.auth.signUp({ email, password: pw })
    setBusy(false)
    if (r.error) setMsg(r.error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : r.error.message)
    else if (mode === 'up' && !r.data.session) setMsg('Conta criada. Confirme o e-mail que enviamos e depois entre.') }
  return <div className="login"><form onSubmit={go}><h1>BRASILEIRÃO<br/>SIMULATOR</h1>
    <input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"/>
    <input type="password" placeholder="Senha (mín. 6 caracteres)" value={pw} onChange={e => setPw(e.target.value)} required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'}/>
    <button disabled={busy}>{mode === 'in' ? 'Entrar' : 'Criar conta'}</button>
    {msg && <p className="msg">{msg}</p>}
    <a onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg('') }}>{mode === 'in' ? 'Não tem conta? Criar conta' : 'Já tem conta? Entrar'}</a></form></div>
}
