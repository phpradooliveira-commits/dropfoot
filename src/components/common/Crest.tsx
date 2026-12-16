import { useState } from 'react'
import { COLORS } from '../../data/colors'
import { byId } from '../../data/clubs'
/** Tenta /escudos/<id>.png; se não existir, desenha um escudo com as cores do clube. */
export default function Crest({ id, size = 20 }: { id: string; size?: number }) {
  const [err, setErr] = useState(false)
  const [bg, fg] = COLORS[id] ?? ['#333', '#fff']
  if (!err) return <img className="crest" src={(window as unknown as { __CRESTS?: Record<string, string> }).__CRESTS?.[id] ?? `/escudos/${id}.png`} width={size} height={size} alt="" onError={() => setErr(true)} />
  return <svg className="crest" width={size} height={size} viewBox="0 0 24 24"><path d="M2 2h20v10c0 6-5 9-10 11C7 21 2 18 2 12z" fill={bg} stroke={fg} strokeWidth="1.2"/>
    <text x="12" y="14.5" textAnchor="middle" fontSize="7" fontWeight="700" fill={fg}>{byId(id).name.slice(0,3).toUpperCase()}</text></svg>
}
