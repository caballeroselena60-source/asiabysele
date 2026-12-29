// mp-cancelar · cancela la suscripción paga de la persona con sesión iniciada.
// Mantiene el acceso hasta la fecha de renovación ya pagada (eso lo resuelve nivel_usuario en la base).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGENES = ["https://asiabysele.com.ar", "https://www.asiabysele.com.ar"];
function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (req: Request, c: unknown, s = 200) => new Response(JSON.stringify(c), { status: s, headers: { ...cors(req), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "método no permitido" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: u } = await admin.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""));
    if (!u?.user) return json(req, { error: "iniciá sesión" }, 401);
    const { data: m } = await admin.from("membresias").select("*").eq("user_id", u.user.id).maybeSingle();
    if (!m || m.plan === "visitor") return json(req, { error: "no tenés una suscripción paga" }, 400);
    if (m.estado === "cancelada") return json(req, { ok: true, ya: true, renovacion_at: m.renovacion_at });

    if (m.origen === "mercadopago" && m.mp_preapproval_id) {
      const token = Deno.env.get("MP_ACCESS_TOKEN");
      if (!token) return json(req, { pendiente: true, error: "Mercado Pago no está configurado todavía" }, 503);
      const r = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(m.mp_preapproval_id)}`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }), signal: AbortSignal.timeout(15_000),
      });
      if (!r.ok) { console.error("cancelar", r.status, await r.text()); return json(req, { error: "Mercado Pago no pudo cancelar ahora. Probá en unos minutos." }, 502); }
    }
    // si nunca se confirmó el pago, la pendiente pasa directo a vencida
    const estado = m.estado === "pendiente" ? "vencida" : "cancelada";
    const { error: em } = await admin.from("membresias").update({ estado, cancelada_at: new Date().toISOString(), actualizado_at: new Date().toISOString() }).eq("user_id", u.user.id);
    if (em) throw em;
    // libera la reserva de cupo fundador si nunca llegó a pagar
    if (estado === "vencida" && m.fundador) await admin.rpc("liberar_cupo_fundador", { p_user: u.user.id, p_plan: m.plan });
    await admin.from("pagos").insert({ user_id: u.user.id, tipo: "cancelacion", plan: m.plan, periodo: m.periodo, estado: "cancelled", detalle: { pedido_por: "usuario" } });
    return json(req, { ok: true, renovacion_at: m.renovacion_at });
  } catch (e) {
    console.error("mp-cancelar", e);
    return json(req, { error: "error inesperado" }, 500);
  }
});
