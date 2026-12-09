// The shared brain: where confirmed wordings are sent and read. This key is Supabase's public "anon" key;
// the database only lets it ADD a wording and READ the approved list (see supabase/setup.sql).
window.TB_BRAIN = { url: "", key: "" };
