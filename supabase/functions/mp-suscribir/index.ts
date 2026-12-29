// mp-suscribir · crea la suscripción en Mercado Pago para la persona que tiene la sesión iniciada.
// El precio SIEMPRE sale de la base (tabla planes), nunca del navegador.
// Si falta MP_ACCESS_TOKEN responde 503 con { pendiente: true }: no simula pagos ni reserva cupos.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGENES = ["https://asiabysele.com.ar", "https://www.asiabysele.com.ar"];
function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function json(req: Request, cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "método no permitido" }, 405);
  // si algo falla después de reservar, se libera el cupo
  let liberar: () => Promise<void> = async () => {};
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u, error: eu } = await admin.auth.getUser(token);
    if (eu || !u?.user) return json(req, { error: "iniciá sesión para suscribirte" }, 401);
    const user = u.user;
    if (!user.email_confirmed_at) return json(req, { error: "primero confirmá tu mail" }, 403);

    let body: { plan?: string; periodo?: string } = {};
    try { body = await req.json(); } catch { /* vacío */ }
    const plan = String(body.plan || "");
    const periodo = body.periodo === "anual" ? "anual" : "mensual";
    if (!["insider", "icon"].includes(plan)) return json(req, { error: "plan inválido" }, 400);

    const { data: p } = await admin.from("planes").select("*").eq("id", plan).eq("activo", true).maybeSingle();
    if (!p) return json(req, { error: "ese plan no está disponible" }, 400);

    // ya tiene una membresía paga vigente → que la cambie desde su cuenta
    const { data: actual } = await admin.from("membresias").select("*").eq("user_id", user.id).maybeSingle();
    if (actual && actual.estado === "activa" && actual.plan === plan && actual.periodo === periodo) {
      return json(req, { error: "ya tenés este plan activo" }, 409);
    }
    // freno simple contra clics repetidos: una solicitud nueva por minuto
    if (actual && actual.estado === "pendiente" && Date.now() - new Date(actual.actualizado_at).getTime() < 60_000) {
      return json(req, { error: "ya estamos preparando tu pago, esperá un minuto" }, 429);
    }

    const mpToken = Deno.env.get("MP_ACCESS_TOKEN");
    if (!mpToken) {
      return json(req, { pendiente: true, error: "los pagos todavía no están habilitados: falta configurar Mercado Pago." }, 503);
    }

    // precio fundador: solo mensual y con la promo activa. el cupo se reserva en la base con un candado,
    // así nunca hay más reservas y ventas que cupos aunque lleguen muchos pedidos a la vez
    let precio = periodo === "anual" ? p.precio_anual : p.precio_mensual;
    let fundador = false;
    if (periodo === "mensual" && p.precio_fundador_mensual != null) {
      const { data: cfg } = await admin.from("config").select("valor").eq("clave", "promo_fundadores").maybeSingle();
      if (cfg?.valor?.activa) {
        const { data: hay, error: er } = await admin.rpc("reservar_cupo_fundador", { p_user: user.id, p_plan: plan });
        if (er) throw er;
        if (hay === true) {
          precio = p.precio_fundador_mensual;
          fundador = true;
          liberar = async () => { await admin.rpc("liberar_cupo_fundador", { p_user: user.id, p_plan: plan }); };
        }
      }
    }

    const volver = Deno.env.get("MP_BACK_URL") || "https://asiabysele.com.ar/cuenta?pago=volviste";
    const r = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: { Authorization: `Bearer ${mpToken}`, "Content-Type": "application/json", "X-Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({
        reason: `Asia by Selena · Members Club · ${p.nombre} ${periodo}`,
        external_reference: `${user.id}|${plan}|${periodo}|${fundador ? 1 : 0}`,
        payer_email: user.email,
        auto_recurring: { frequency: periodo === "anual" ? 12 : 1, frequency_type: "months", transaction_amount: precio, currency_id: "ARS" },
        back_url: volver,
        status: "pending",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const mp = await r.json().catch(() => ({}));
    if (!r.ok || !mp?.init_point) {
      console.error("mp preapproval", r.status, JSON.stringify(mp).slice(0, 500));
      await liberar();
      return json(req, { error: "Mercado Pago no respondió. Probá de nuevo en unos minutos." }, 502);
    }

    // queda pendiente hasta que el webhook confirme el pago: volver de la pantalla de pago no activa nada
    const fila = { user_id: user.id, plan, periodo, estado: "pendiente", precio_ars: precio, fundador, mp_preapproval_id: mp.id, origen: "mercadopago", actualizado_at: new Date().toISOString() };
    if (actual && ["activa", "cancelada"].includes(actual.estado) && actual.renovacion_at && new Date(actual.renovacion_at) > new Date()) {
      // cambio de plan: no le sacamos el acceso actual; el nuevo se aplica cuando MP confirme
      await admin.from("pagos").insert({ user_id: user.id, mp_id: `pre:${mp.id}`, tipo: "cambio_solicitado", plan, periodo, monto: precio, estado: "pending", detalle: { desde: actual.plan } });
    } else {
      const { error: em } = await admin.from("membresias").upsert(fila, { onConflict: "user_id" });
      if (em) throw em;
    }
    if (fundador) await admin.from("reservas_fundador").update({ mp_preapproval_id: mp.id }).eq("user_id", user.id).eq("plan", plan);
    return json(req, { init_point: mp.init_point, precio, fundador });
  } catch (e) {
    console.error("mp-suscribir", e);
    await liberar().catch(() => {});
    return json(req, { error: "error inesperado" }, 500);
  }
});
