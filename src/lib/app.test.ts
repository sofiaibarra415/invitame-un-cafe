import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { MAX_COFFEES, MAX_MESSAGE, MAX_NAME, parseOrder, type Order } from "./coffee.ts";
import { buildOrder, createCheckout, findOutcome, outcomeOf } from "./mercadopago.ts";

const ORDER: Order = { coffees: 2, name: "Ana", message: "Hola", email: "ana@example.com" };
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("accepts a valid order and trims the texts", () => {
  const input = { coffees: 2, name: " Ana ", message: " Hola ", email: " ana@example.com " };
  assert.deepEqual(parseOrder(input, true), { order: ORDER });
});

test("rejects counts that are not whole numbers from 1 to 10", () => {
  for (const coffees of [0, -1, 11, 1.5, "3", null, NaN, undefined]) {
    assert.ok("error" in parseOrder({ coffees }, false), String(coffees));
  }
});

test("rejects texts that are too long or are not texts", () => {
  assert.ok("error" in parseOrder({ coffees: 1, name: "a".repeat(MAX_NAME + 1) }, false));
  assert.ok("error" in parseOrder({ coffees: 1, message: "a".repeat(MAX_MESSAGE + 1) }, false));
  assert.ok("error" in parseOrder({ coffees: 1, name: {} }, false));
  assert.ok("error" in parseOrder(null, false));
});

test("asks for an email only when the payment is real", () => {
  assert.ok("order" in parseOrder({ coffees: 1 }, false));
  for (const email of [undefined, "", "ana", "ana@", "ana@example", 3]) {
    assert.ok("error" in parseOrder({ coffees: 1, email }, true), String(email));
  }
});

test("the price comes from the server even if the browser sends another", () => {
  const parsed = parseOrder({ ...ORDER, unit_price: "1.00", total_amount: "1.00" }, true);
  assert.ok("order" in parsed);
  const body = buildOrder(parsed.order, "https://example.com", "ref");
  assert.equal(body.items[0].unit_price, "2000.00");
  assert.equal(body.total_amount, "4000.00");
});

test("the total always matches the items, and texts fit Mercado Pago's limits", () => {
  for (let coffees = 1; coffees <= MAX_COFFEES; coffees++) {
    const longest = { ...ORDER, coffees, name: "a".repeat(MAX_NAME), message: "b".repeat(MAX_MESSAGE) };
    const { items, total_amount } = buildOrder(longest, "https://example.com", "ref");
    assert.equal(Number(items[0].unit_price) * items[0].quantity, Number(total_amount));
    assert.ok(items[0].description!.length <= 256);
  }
});

test("only sends return pages on https", () => {
  const online = buildOrder(ORDER, "https://example.com", "r").config?.online;
  assert.equal(online?.success_url, "https://example.com/resultado");
  assert.equal(buildOrder(ORDER, "http://localhost:3000", "r").config, undefined);
});

test("creates the order and returns where to pay it", async () => {
  let sent: Request | undefined;
  globalThis.fetch = async (url, init) => {
    sent = new Request(url as string, init);
    return Response.json({ id: "ORD1", checkout_url: "https://mp.example/pay" }, { status: 201 });
  };
  assert.deepEqual(await createCheckout(ORDER, "token"), { id: "ORD1", url: "https://mp.example/pay" });
  assert.equal(sent?.url, "https://api.mercadopago.com/v1/orders");
  const body = await sent?.json();
  assert.equal(sent?.headers.get("X-Idempotency-Key"), body.external_reference);
  assert.match(body.external_reference, /^[\w-]{1,64}$/);
});

test("fails when Mercado Pago rejects the order", async () => {
  globalThis.fetch = async () => Response.json({}, { status: 401 });
  await assert.rejects(createCheckout(ORDER, "token"), /401/);
});

test("reads how the order ended", () => {
  const status = (value: string) => outcomeOf({ status: value, total_amount: "4000.00" }).status;
  assert.deepEqual(outcomeOf({ status: "processed", total_amount: "4000.00" }), {
    status: "approved",
    amount: 4000,
  });
  assert.equal(status("processing"), "pending");
  assert.equal(status("action_required"), "pending");
  assert.equal(status("failed"), "rejected");
  for (const other of ["created", "canceled", "expired", "refunded", "charged_back"]) {
    assert.equal(status(other), "unknown", other);
  }
});

test("does not call Mercado Pago with a strange order id", async () => {
  globalThis.fetch = async () => assert.fail("should not be called");
  for (const id of ["", "../users/me", "ORD1?x=1"]) {
    assert.deepEqual(await findOutcome(id, "token"), { status: "unknown" });
  }
});
