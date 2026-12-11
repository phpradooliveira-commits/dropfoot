export type Stone = [number, number]
export interface Club { id: string; name: string; rank: number; provisional?: boolean }
export interface Match { id: string; round: number; group: string; home: string; away: string; hg?: number; ag?: number; stone?: Stone }
export interface DominoState { stock: Stone[]; cycle: number; history: { matchId: string; stone: Stone; cycle: number }[] }
export interface Row { id: string; p: number; j: number; v: number; e: number; d: number; gf: number; ga: number; gd: number }
export interface GameState { version: 1; season: number; phase: 'B-grupos'; round: number; groups: Record<string, string[]>; matches: Match[]; domino: DominoState; tiebreak: Record<string, number> }
