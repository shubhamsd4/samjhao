/** What a browser is told about who is logged in. `google` is whether logging in is set up. */
export interface Me { user: { id: string; name: string; email: string } | null; google: boolean; /** Lessons they can still start without logging in. Null: as many as they like. */ left: number | null }
/** One lesson on the list, as it travels between browser and server. No entry: it was taken off. */
export interface Row { id: string; changed: number; entry: Record<string, unknown> | null }
export const MOST_ROWS = 500;
/** Seconds between two signs that someone is still in their lesson. */
export const BEAT = 15;
