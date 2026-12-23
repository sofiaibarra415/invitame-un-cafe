"use client";

import { useEffect, useState } from "react";
import {
  coffeesLabel,
  formatPesos,
  MAX_COFFEES,
  MAX_EMAIL,
  MAX_MESSAGE,
  MAX_NAME,
  totalFor,
} from "@/lib/coffee";
import { Pour } from "./Pour";

const FIELD =
  "mt-2 block w-full rounded-2xl border border-ink/25 bg-white/75 px-4 py-3 text-base text-ink outline-none transition focus:border-cherry focus:ring-4 focus:ring-cherry/20";

export function InviteForm({ demo }: { demo: boolean }) {
  const [coffees, setCoffees] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = formatPesos(totalFor(coffees));

  // Going back from Mercado Pago can restore the page as it was left, with the
  // button still waiting.
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), coffees }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error);
      }
      window.location.assign(data.url);
    } catch (reason) {
      const known = reason instanceof Error && !(reason instanceof TypeError || reason instanceof SyntaxError);
      setError(known ? reason.message : "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.");
      setBusy(false);
    }
  }

  return (
    <>
      <Pour level={0.12 + (coffees / MAX_COFFEES) * 0.88} />

      <form onSubmit={handleSubmit} className="mt-8 max-w-md">
        <label className="block">
          <span className="flex items-baseline justify-between font-display font-bold">
            <span className="text-3xl">{coffeesLabel(coffees)}</span>
            <span className="text-xl">{total}</span>
          </span>
          <span className="sr-only">Cantidad de cafés</span>
          <input
            type="range"
            min={1}
            max={MAX_COFFEES}
            value={coffees}
            onChange={(event) => setCoffees(Number(event.target.value))}
            aria-valuetext={`${coffeesLabel(coffees)}, ${total}`}
            className="pour mt-2"
          />
        </label>

        {!demo && (
          <label className="mt-4 block text-sm font-medium">
            Tu mail, para el pago
            <input
              name="email"
              type="email"
              required
              maxLength={MAX_EMAIL}
              autoComplete="email"
              className={FIELD}
            />
          </label>
        )}
        <label className="mt-4 block text-sm font-medium">
          Tu nombre (opcional)
          <input name="name" maxLength={MAX_NAME} autoComplete="name" className={FIELD} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Un mensaje (opcional)
          <textarea name="message" maxLength={MAX_MESSAGE} rows={2} className={`${FIELD} resize-none`} />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-full bg-raspberry px-6 py-4 font-display text-lg font-bold text-white transition hover:bg-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cherry disabled:opacity-60"
        >
          {busy ? "Un momento..." : demo ? `Probar con ${total}` : `Pagar ${total} con Mercado Pago`}
        </button>
        <p role="alert" className="mt-3 text-sm font-medium text-raspberry empty:hidden">
          {error}
        </p>
        {demo && (
          <p className="mt-3 text-sm text-muted">
            Es una demo: podés hacer todo el recorrido y no se cobra nada.
          </p>
        )}
      </form>

      <span
        aria-hidden
        className="pointer-events-none absolute right-[4vw] top-1/2 hidden -translate-y-1/2 select-none font-display text-[38vw] font-bold leading-none tracking-tighter text-raspberry lg:block xl:text-[40vw]"
      >
        {coffees}
      </span>
    </>
  );
}
