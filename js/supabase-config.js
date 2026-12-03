// Isi dua nilai ini dari Supabase Dashboard > Project Settings > API.
// Gunakan Project URL dan anon/public key. Jangan pernah gunakan service_role key di browser.
const SUPABASE_URL = "https://jerjldshujuhapipfzkv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Bbpskz5U1zEMQQxmMZ5F6g_D_CvtXmD";

let supabaseClient = null;
if (window.supabase && SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("ISI_") && !SUPABASE_ANON_KEY.includes("ISI_")) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
function isSupabaseConfigured() { return !!supabaseClient; }
