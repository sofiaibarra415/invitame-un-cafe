/** Price of one coffee, in Argentine pesos. The server always uses this one. */
export const COFFEE_PRICE = 2000;
export const MAX_COFFEES = 10;
export const MAX_NAME = 60;
export const MAX_MESSAGE = 180;
export const MAX_EMAIL = 128;

export type Order = { coffees: number; name: string; message: string; email: string };

export function totalFor(coffees: number) {
  return coffees * COFFEE_PRICE;
}

export function formatPesos(amount: number) {
  return `$${amount.toLocaleString("es-AR")}`;
}

export function coffeesLabel(coffees: number) {
  return coffees === 1 ? "1 café" : `${coffees} cafés`;
}

export function isCoffeeCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_COFFEES;
}

/**
 * Checks what came from the browser. Never reads a price from it. The email is
 * only needed for real payments: Mercado Pago does not take an order without it.
 */
export function parseOrder(input: unknown, emailRequired: boolean): { order: Order } | { error: string } {
  if (typeof input !== "object" || input === null) {
    return { error: "No entendimos el pedido." };
  }
  const { coffees, name = "", message = "", email = "" } = input as Record<string, unknown>;
  if (!isCoffeeCount(coffees)) {
    return { error: `Elegí entre 1 y ${MAX_COFFEES} cafés.` };
  }
  if (typeof name !== "string" || name.length > MAX_NAME) {
    return { error: `El nombre puede tener hasta ${MAX_NAME} caracteres.` };
  }
  if (typeof message !== "string" || message.length > MAX_MESSAGE) {
    return { error: `El mensaje puede tener hasta ${MAX_MESSAGE} caracteres.` };
  }
  if (typeof email !== "string" || email.length > MAX_EMAIL) {
    return { error: "Revisá el mail." };
  }
  if (emailRequired && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return { error: "Escribí un mail válido: Mercado Pago lo necesita para el pago." };
  }
  return {
    order: { coffees, name: name.trim(), message: message.trim(), email: email.trim() },
  };
}
