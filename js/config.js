// Kwizlekt configuration.
//
// Leave both values empty to run in LOCAL TEST MODE: host and players talk
// through the browser itself, so players must be other tabs in the same
// browser. Good for rehearsing a quiz; useless for phones.
//
// For a real game, create a free Supabase project and paste its Project URL
// and publishable (anon) key here. Kwizlekt only uses Supabase Realtime broadcast:
// no tables, no auth, no data stored. The anon key is meant to be public.
export const CONFIG = {
  supabaseUrl: 'https://xmzqylxvtlxkygvsmggt.supabase.co',
  supabaseAnonKey: 'sb_publishable_9wawi9nDrnByYk1XxAOQqw_jx9wY4Ji',
};
