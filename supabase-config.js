// ===== MedAceUK Supabase connection =====
// 1) In Supabase open: Project Settings -> API
// 2) Replace the TWO values below (keep the quote marks and the comma)
// 3) Save, put this file in the same folder as admin.html, then redeploy

window.MEDACE_CONFIG = {
  url: "PASTE-YOUR-PROJECT-URL-HERE",        // looks like https://abcdefghijkl.supabase.co
  anonKey: "PASTE-YOUR-ANON-PUBLIC-KEY-HERE" // long text starting eyJ... (NOT the secret key)
};
