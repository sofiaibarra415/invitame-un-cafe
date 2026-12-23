import assert from "node:assert/strict";
import { test } from "node:test";
import { COFFEE_PRICE, parseOrder } from "./coffee.ts";
import { buildPreference, findOutcome, outcomeOf } from "./mercadopago.ts";

test("accepts a valid order and trims the texts", () => {
  assert.deepEqual(parseOrder({ coffees: 3, name: " Ana ", message: " Hola " }), {
    order: { coffees: 3, name: "Ana", message: "Hola" },
  });
});

test("rejects counts that are not whole numbers from 1 to 10", () => {
  for (const coffees of [0, -1, 11, 1.5, "3", null, NaN, undefined]) {
    assert.ok("error" in parseOrder({ coffees }), String(coffees));
  }
});

test("rejects texts that are too long or are not texts", () => {
  assert.ok("error" in parseOrder({ coffees: 1, name: "a".repeat(61) }));
  assert.ok("error" in parseOrder({ coffees: 1, message: "a".repeat(281) }));
  assert.ok("error" in parseOrder({ coffees: 1, name: {} }));
  assert.ok("error" in parseOrder(null));
});

test("the price comes from the server even if the browser sends another", () => {
  const parsed = parseOrder({ coffees: 2, unit_price: 1, amount: 1 });
  assert.ok("order" in parsed);
  const { items } = buildPreference(parsed.order, "https://example.com", "ref");
  assert.equal(items[0].unit_price, COFFEE_PRICE);
  assert.equal(items[0].quantity, 2);
});

test("only asks for the automatic return on https", () => {
  const order = { coffees: 1, name: "", message: "" };
  assert.equal(buildPreference(order, "https://example.com", "r").auto_return, "approved");
  assert.equal(buildPreference(order, "http://localhost:3000", "r").auto_return, undefined);
});

test("reads how the payment ended, only for its own reference", () => {
  const payment = { status: "approved", transaction_amount: 4000, external_reference: "a" };
  assert.deepEqual(outcomeOf(payment, "a"), { status: "approved", amount: 4000 });
  assert.deepEqual(outcomeOf(payment, "b"), { status: "unknown" });
  assert.deepEqual(outcomeOf({ status: "approved" }, ""), { status: "unknown" });
  assert.equal(outcomeOf({ ...payment, status: "in_process" }, "a").status, "pending");
  assert.equal(outcomeOf({ ...payment, status: "rejected" }, "a").status, "rejected");
  assert.equal(outcomeOf({ ...payment, status: "refunded" }, "a").status, "unknown");
});

test("does not call Mercado Pago with an id that is not a number", async () => {
  assert.deepEqual(await findOutcome("../users/me", "a", "token"), { status: "unknown" });
});
