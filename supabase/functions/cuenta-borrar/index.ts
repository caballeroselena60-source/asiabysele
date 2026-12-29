// cuenta-borrar · borra la cuenta y los datos de la persona con sesión iniciada (derecho de supresión, ley 25.326).
// Pide escribir la palabra BORRAR como confirmación. No deja borrar si hay una suscripción paga activa sin cancelar.
// El historial de pagos se conserva sin el vínculo a la persona (user_id queda vacío) por obligaciones contables.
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
    let body: { confirmar?: string } = {};
    try { body = await req.json(); } catch { /* vacío */ }
    if (body.confirmar !== "BORRAR") return json(req, { error: "escribí BORRAR para confirmar" }, 400);
    const { data: m } = await admin.from("membresias").select("estado,origen").eq("user_id", u.user.id).maybeSingle();
    if (m && m.estado === "activa" && m.origen === "mercadopago") return json(req, { error: "primero cancelá tu suscripción paga desde tu cuenta" }, 409);
    // el newsletter guardado con la cuenta se borra con ella (las demás tablas caen en cascada)
    await admin.from("suscripciones").delete().eq("user_id", u.user.id);
    const { data: lista } = await admin.storage.from("avatares").list(u.user.id);
    if (lista?.length) await admin.storage.from("avatares").remove(lista.map((f) => `${u.user!.id}/${f.name}`));
    const { error } = await admin.auth.admin.deleteUser(u.user.id);
    if (error) { console.error("borrar", error); return json(req, { error: "no pudimos borrar la cuenta ahora" }, 500); }
    return json(req, { ok: true });
  } catch (e) {
    console.error("cuenta-borrar", e);
    return json(req, { error: "error inesperado" }, 500);
  }
});
