import { COFFEE_PRICE, coffeesLabel, type Order } from "./coffee.ts";

const API = "https://api.mercadopago.com";
const TIMEOUT_MS = 10_000;

/** Without a token the app runs as a demo: same steps, but nobody is charged. */
export function accessToken() {
  return process.env.MP_ACCESS_TOKEN?.trim() || null;
}

/** Public address of the site. Comes from settings, never from the request. */
export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

export function buildPreference(order: Order, site: string, reference: string) {
  const back = `${site}/resultado`;
  return {
    items: [
      {
        id: "cafe",
        title: `Invitación: ${coffeesLabel(order.coffees)}`,
        quantity: order.coffees,
        unit_price: COFFEE_PRICE,
        currency_id: "ARS",
      },
    ],
    external_reference: reference,
    metadata: { name: order.name, message: order.message },
    back_urls: { success: back, pending: back, failure: back },
    // Mercado Pago only accepts the automatic return on public https sites.
    auto_return: site.startsWith("https://") ? "approved" : undefined,
  };
}

/** Creates the payment at Mercado Pago and returns the page where it is paid. */
export async function createCheckout(order: Order, token: string) {
  const reference = crypto.randomUUID();
  const response = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": reference,
    },
    body: JSON.stringify(buildPreference(order, siteUrl(), reference)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Mercado Pago answered ${response.status} creating the preference`);
  }
  const { init_point } = (await response.json()) as { init_point?: string };
  if (!init_point) {
    throw new Error("Mercado Pago did not return a payment link");
  }
  return init_point;
}

export type Outcome =
  | { status: "approved" | "pending" | "rejected"; amount: number }
  | { status: "unknown" };

/** The part of a Mercado Pago payment this app reads. */
export type Payment = { status?: string; transaction_amount?: number; external_reference?: string };

export function outcomeOf(payment: Payment, reference: string): Outcome {
  if (!reference || payment.external_reference !== reference) {
    return { status: "unknown" };
  }
  const amount = payment.transaction_amount ?? 0;
  switch (payment.status) {
    case "approved":
      return { status: "approved", amount };
    case "pending":
    case "in_process":
    case "authorized":
      return { status: "pending", amount };
    case "rejected":
    case "cancelled":
      return { status: "rejected", amount };
    default:
      return { status: "unknown" };
  }
}

/**
 * Asks Mercado Pago how a payment ended. The address bar also says it, but
 * anyone can edit that, so it is never trusted.
 */
export async function findOutcome(paymentId: string, reference: string, token: string): Promise<Outcome> {
  if (!/^\d{1,20}$/.test(paymentId)) {
    return { status: "unknown" };
  }
  try {
    const response = await fetch(`${API}/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? outcomeOf((await response.json()) as Payment, reference) : { status: "unknown" };
  } catch {
    return { status: "unknown" };
  }
}
