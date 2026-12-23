import { COFFEE_PRICE, coffeesLabel, totalFor, type Order } from "./coffee.ts";

const API = "https://api.mercadopago.com";
const TIMEOUT_MS = 10_000;

/** Cookie with the id of the order this browser went to pay. */
export const ORDER_COOKIE = "order";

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

/** What the person wrote, on one line, to read it next to the payment. */
function noteFrom({ name, message }: Order) {
  const note = [name && `De ${name}`, message].filter(Boolean).join(": ");
  return note.replace(/\s+/g, " ") || undefined;
}

/** The body of the order, as Checkout Pro asks for it in the Orders API. */
export function buildOrder(order: Order, site: string, reference: string) {
  const back = `${site}/resultado`;
  return {
    type: "online",
    processing_mode: "manual",
    capture_mode: "automatic_async",
    total_amount: totalFor(order.coffees).toFixed(2),
    external_reference: reference,
    payer: { email: order.email },
    items: [
      {
        title: order.coffees === 1 ? "Un café" : "Cafés",
        description: noteFrom(order),
        quantity: order.coffees,
        unit_price: COFFEE_PRICE.toFixed(2),
      },
    ],
    description: `Invitación: ${coffeesLabel(order.coffees)}`,
    // Coming back only works on a public https site, not on localhost.
    config: site.startsWith("https://")
      ? {
          online: {
            success_url: back,
            pending_url: back,
            failure_url: back,
            auto_return: "approved",
          },
        }
      : undefined,
  };
}

/** Creates the order at Mercado Pago. Returns its id and the page to pay it. */
export async function createCheckout(order: Order, token: string) {
  const reference = crypto.randomUUID();
  const response = await fetch(`${API}/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": reference,
    },
    body: JSON.stringify(buildOrder(order, siteUrl(), reference)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Mercado Pago answered ${response.status} creating the order`);
  }
  const { id, checkout_url } = (await response.json()) as { id?: string; checkout_url?: string };
  if (!id || !checkout_url) {
    throw new Error("Mercado Pago did not return a payment link");
  }
  return { id, url: checkout_url };
}

export type Outcome =
  | { status: "approved" | "pending" | "rejected"; amount: number }
  | { status: "unknown" };

/** The part of a Mercado Pago order this app reads. */
export type PaidOrder = { status?: string; total_amount?: string };

export function outcomeOf(order: PaidOrder): Outcome {
  const amount = Number(order.total_amount) || 0;
  switch (order.status) {
    case "processed":
      return { status: "approved", amount };
    case "processing":
    case "action_required":
      return { status: "pending", amount };
    case "failed":
      return { status: "rejected", amount };
    default:
      return { status: "unknown" };
  }
}

/**
 * Asks Mercado Pago how an order ended. The address bar also says it, but
 * anyone can edit that, so it is never trusted.
 */
export async function findOutcome(orderId: string, token: string): Promise<Outcome> {
  if (!/^[A-Za-z0-9]{1,64}$/.test(orderId)) {
    return { status: "unknown" };
  }
  try {
    const response = await fetch(`${API}/v1/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? outcomeOf((await response.json()) as PaidOrder) : { status: "unknown" };
  } catch {
    return { status: "unknown" };
  }
}
