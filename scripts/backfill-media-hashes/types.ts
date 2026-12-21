export type Result =
  | { ok: true; sha256: string; phash: bigint; dhash: bigint; size: number }
  | { ok: false; error: string }
export type Row = { id: number; animeId: number; src: string }
export type Done = { row: Row; result: Result }
