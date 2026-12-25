(function () {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || url.includes("PEGA_AQUI") || key.includes("PEGA_AQUI")) {
    window.supabaseClient = null;
    return;
  }
  if (!window.supabase || !window.supabase.createClient) {
    window.supabaseClient = null;
    console.error("No se pudo cargar supabase-js.");
    return;
  }
  window.supabaseClient = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
})();
