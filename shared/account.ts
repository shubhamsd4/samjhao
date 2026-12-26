/** What a browser is told about who is logged in. `google` is whether logging in is set up. */
export interface Me { user: { id: string; name: string; email: string } | null; google: boolean }
/** One lesson on the list, as it travels between browser and server. No entry: it was taken off. */
export interface Row { id: string; changed: number; entry: Record<string, unknown> | null }
export const MOST_ROWS = 500;
