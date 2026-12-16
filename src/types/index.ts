export type Stone = [number, number]
export interface Club { id: string; name: string; rank: number; provisional?: boolean }
export interface Match { id: string; round: number; group: string; home: string; away: string; hg?: number; ag?: number; stone?: Stone; leg?: number; pens?: { a: boolean[]; b: boolean[] } }
export interface DominoState { stock: Stone[]; cycle: number; history: { matchId: string; stone: Stone; cycle: number }[] }
export interface Row { id: string; p: number; j: number; v: number; e: number; d: number; gf: number; ga: number; gd: number }
export interface SerieA { groups: { A: string[]; B: string[] }; matches: Match[]; round: number; domino: DominoState; tiebreak: Record<string, number>; seeds?: string[]; hex?: string[]; champion?: string }
export interface Result { champA: string; viceA: string; champB: string; relA: string[]; promB: string[]; relB: string[]; remB: string[] }
export interface GameState { version: 1; season: number; phase: 'B-grupos' | 'B-semi' | 'B-final' | 'A-regular' | 'A-playoffs' | 'A-hex' | 'fim'; result?: Result; aIds?: string[]; bIds?: string[]; out?: string[]; camp?: string[]; bChampion?: string; serieA?: SerieA; round: number; groups: Record<string, string[]>; matches: Match[]; domino: DominoState; tiebreak: Record<string, number> }
