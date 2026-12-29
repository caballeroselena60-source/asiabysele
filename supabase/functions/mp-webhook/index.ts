// mp-webhook · recibe las notificaciones de Mercado Pago.
// 1) verifica la firma x-signature con MP_WEBHOOK_SECRET (si no coincide, no toca nada)
// 2) vuelve a pedir el recurso a la API de Mercado Pago (no confía en el cuerpo recibido)
// 3) recién ahí actualiza la membresía y el historial de pagos
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const MP = "https://api.mercadopago.com";

async function hmacHex(secreto: string, texto: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(s)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function igualSeguro(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function mpGet(ruta: string, token: string) {
  const r = await fetch(MP + ruta, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`mp ${ruta} ${r.status}`);
  return await r.json();
}
function ref(external: string | undefined) {
  const [user_id, plan, periodo, f] = String(external || "").split("|");
  if (!/^[0-9a-f-]{36}$/.test(user_id || "") || !["insider", "icon"].includes(plan)) return null;
  return { user_id, plan, periodo: periodo === "anual" ? "anual" : "mensual", fundador: f === "1" };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok", { status: 200 });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const secreto = Deno.env.get("MP_WEBHOOK_SECRET");
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  const u = new URL(req.url);
  let cuerpo: Record<string, unknown> = {};
  try { cuerpo = await req.json(); } catch { /* sin cuerpo */ }
  const tipo = String(u.searchParams.get("type") || u.searchParams.get("topic") || cuerpo.type || cuerpo.topic || "");
  const dataId = String(u.searchParams.get("data.id") || (cuerpo.data as { id?: string })?.id || u.searchParams.get("id") || "");

  // registro de auditoría (sin datos de tarjeta: MP nunca los manda en la notificación)
  const { data: ev } = await admin.from("webhook_eventos").insert({ tipo, recurso_id: dataId, cuerpo }).select("id").single();
  const marcar = (campos: Record<string, unknown>) => ev && admin.from("webhook_eventos").update(campos).eq("id", ev.id);

  if (!secreto || !token) { await marcar({ firma_ok: false, error: "mercado pago sin configurar" }); return new Response("pendiente", { status: 503 }); }

  // ---- firma ----
  const sig = req.headers.get("x-signature") || "";
  const reqId = req.headers.get("x-request-id") || "";
  const partes = Object.fromEntries(sig.split(",").map((p) => p.trim().split("=").map((x) => x.trim())));
  const ts = partes["ts"], v1 = partes["v1"];
  const idFirma = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifiesto = "";
  if (idFirma) manifiesto += `id:${idFirma};`;
  if (reqId) manifiesto += `request-id:${reqId};`;
  if (ts) manifiesto += `ts:${ts};`;
  const ok = !!(ts && v1) && igualSeguro(await hmacHex(secreto, manifiesto), v1);
  // rechaza notificaciones viejas (más de 10 minutos) para evitar reenvíos
  const fresca = ts ? Math.abs(Date.now() - Number(ts) * (String(ts).length > 11 ? 1 : 1000)) < 10 * 60_000 : false;
  if (!ok || !fresca) { await marcar({ firma_ok: false, error: ok ? "notificación vieja" : "firma inválida" }); return new Response("firma inválida", { status: 401 }); }
  await marcar({ firma_ok: true });

  try {
    if (tipo.includes("preapproval") && !tipo.includes("authorized_payment")) {
      // estado de la suscripción: pending | authorized | paused | cancelled
      const pre = await mpGet(`/preapproval/${encodeURIComponent(dataId)}`, token);
      const r = ref(pre.external_reference);
      if (!r) throw new Error("external_reference inválida");
      const { data: actual } = await admin.from("membresias").select("*").eq("user_id", r.user_id).maybeSingle();
      const proxima = pre.next_payment_date ? new Date(pre.next_payment_date).toISOString() : null;
      if (pre.status === "authorized") {
        // precio fundador: se confirma el cupo con candado en la base. si ya no hay lugar (la reserva venció y otra persona lo ocupó),
        // no queda como fundador, se cancela la renovación a ese precio y queda anotado para revisar la devolución.
        let fundador = r.fundador;
        if (fundador) {
          const { data: hayCupo, error: ec } = await admin.rpc("confirmar_cupo_fundador", { p_user: r.user_id, p_plan: r.plan });
          if (ec) throw ec; // error de la base: que Mercado Pago reintente, sin cancelar nada
          if (hayCupo !== true) {
            fundador = false;
            const rc = await fetch(`${MP}/preapproval/${encodeURIComponent(pre.id)}`, { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ status: "cancelled" }), signal: AbortSignal.timeout(15_000) });
            if (!rc.ok) throw new Error(`mp cancelar sin cupo ${rc.status}`);
            await admin.from("pagos").upsert({ user_id: r.user_id, mp_id: `cupo:${pre.id}`, tipo: "cupo_fundador_agotado", plan: r.plan, periodo: r.periodo, monto: pre.auto_recurring?.transaction_amount ?? null, estado: "revisar", detalle: { preapproval: pre.id, nota: "pagó precio fundador sin cupo disponible: se canceló la renovación; revisar devolución o pase a precio regular" } }, { onConflict: "mp_id" });
          }
        }
        // si se pasó a otro plan, cancelamos la suscripción anterior en MP para no cobrar dos veces
        if (actual?.mp_preapproval_id && actual.mp_preapproval_id !== pre.id && actual.origen === "mercadopago") {
          await fetch(`${MP}/preapproval/${encodeURIComponent(actual.mp_preapproval_id)}`, { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ status: "cancelled" }) }).catch(() => {});
        }
        const { error: em } = await admin.from("membresias").upsert({
          user_id: r.user_id, plan: r.plan, periodo: r.periodo, estado: "activa", fundador,
          precio_ars: Math.round(Number(pre.auto_recurring?.transaction_amount || 0)), mp_preapproval_id: pre.id, origen: "mercadopago",
          inicio_at: actual?.inicio_at || new Date().toISOString(), renovacion_at: proxima, cancelada_at: null, actualizado_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (em) throw em;
      } else if (pre.status === "cancelled" || pre.status === "paused") {
        if (actual && actual.mp_preapproval_id === pre.id) {
          // si nunca llegó a pagar, la pendiente vence y libera la reserva de cupo fundador
          const sinPagar = actual.estado === "pendiente";
          const { error: em } = await admin.from("membresias").update({ estado: sinPagar ? "vencida" : "cancelada", cancelada_at: new Date().toISOString(), actualizado_at: new Date().toISOString() }).eq("user_id", r.user_id);
          if (em) throw em;
          if (sinPagar && r.fundador) await admin.rpc("liberar_cupo_fundador", { p_user: r.user_id, p_plan: r.plan });
        }
      }
      await admin.from("pagos").upsert({ user_id: r.user_id, mp_id: `pre:${pre.id}:${pre.status}`, tipo: "suscripcion", plan: r.plan, periodo: r.periodo, monto: pre.auto_recurring?.transaction_amount ?? null, estado: pre.status, detalle: { preapproval: pre.id, proximo_cobro: proxima } }, { onConflict: "mp_id" });
    } else if (tipo.includes("authorized_payment")) {
      // cada cobro de la suscripción
      const ap = await mpGet(`/authorized_payments/${encodeURIComponent(dataId)}`, token);
      const pre = await mpGet(`/preapproval/${encodeURIComponent(ap.preapproval_id)}`, token);
      const r = ref(pre.external_reference);
      if (!r) throw new Error("external_reference inválida");
      const estadoPago = ap.payment?.status || ap.status;
      await admin.from("pagos").upsert({ user_id: r.user_id, mp_id: `ap:${ap.id}`, tipo: "cobro", plan: r.plan, periodo: r.periodo, monto: ap.transaction_amount, moneda: ap.currency_id || "ARS", estado: estadoPago, detalle: { preapproval: pre.id, pago: ap.payment?.id ?? null, intento: ap.retry_attempt ?? null } }, { onConflict: "mp_id" });
      if (["approved", "processed"].includes(estadoPago)) {
        const { error: em } = await admin.from("membresias").update({ estado: "activa", renovacion_at: pre.next_payment_date ? new Date(pre.next_payment_date).toISOString() : null, actualizado_at: new Date().toISOString() }).eq("user_id", r.user_id).eq("mp_preapproval_id", pre.id);
        if (em) throw em;
      } else if (["rejected", "cancelled"].includes(estadoPago)) {
        await admin.from("membresias").update({ estado: "pago_rechazado", actualizado_at: new Date().toISOString() }).eq("user_id", r.user_id).eq("mp_preapproval_id", pre.id);
      }
    } else if (tipo === "payment") {
      // pago suelto: solo se registra en el historial
      const pg = await mpGet(`/v1/payments/${encodeURIComponent(dataId)}`, token);
      const r = ref(pg.external_reference);
      await admin.from("pagos").upsert({ user_id: r?.user_id ?? null, mp_id: `pay:${pg.id}`, tipo: "pago", plan: r?.plan ?? null, periodo: r?.periodo ?? null, monto: pg.transaction_amount, moneda: pg.currency_id, estado: pg.status, detalle: { metodo: pg.payment_type_id, detalle_estado: pg.status_detail } }, { onConflict: "mp_id" });
    }
    await marcar({ procesado: true });
    return new Response("ok", { status: 200 });
  } catch (e) {
    console.error("mp-webhook", e);
    await marcar({ error: String((e as Error).message || e).slice(0, 300) });
    // 500 hace que Mercado Pago reintente más tarde
    return new Response("error", { status: 500 });
  }
});
