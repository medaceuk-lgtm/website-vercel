// Supabase Edge Function: emails you whenever a new contact message arrives.
// Secrets needed (set in Supabase): RESEND_API_KEY, ADMIN_EMAIL
// Optional secret: FROM_EMAIL (e.g. "MedAceUK <hello@yourdomain.com>") once your domain is verified in Resend.

const esc = (s: string) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const rec = payload?.record;
    if (payload?.type !== "INSERT" || !rec) return new Response("ignored", { status: 200 });

    const apiKey = Deno.env.get("RESEND_API_KEY");
    const to = Deno.env.get("ADMIN_EMAIL");
    const from = Deno.env.get("FROM_EMAIL") ?? "MedAceUK <onboarding@resend.dev>";
    if (!apiKey || !to) return new Response("Missing RESEND_API_KEY or ADMIN_EMAIL", { status: 500 });

    const who = rec.name ? String(rec.name) : "Anonymous";
    const when = new Date(rec.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New MedAceUK message from ${who}`,
        text: `From: ${who}\nSent: ${when}\n\n${rec.message}`,
        html: `<p><b>From:</b> ${esc(who)}<br><b>Sent:</b> ${esc(when)}</p>` +
              `<p style="white-space:pre-wrap">${esc(rec.message)}</p>`,
      }),
    });

    if (!res.ok) return new Response(await res.text(), { status: 500 });
    return new Response("sent", { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
});
