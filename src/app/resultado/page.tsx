import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Pour } from "@/components/Pour";
import { coffeesLabel, formatPesos, isCoffeeCount } from "@/lib/coffee";
import { accessToken, findOutcome, ORDER_COOKIE } from "@/lib/mercadopago";

export const metadata: Metadata = {
  title: "Resultado del pago | Invitame un café",
  robots: { index: false },
};

type Search = PageProps<"/resultado">["searchParams"];
type View = { title: string; text: string; level: number };

const text = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

async function readResult(search: Search): Promise<View> {
  const params = await search;
  const token = accessToken();

  if (!token) {
    const coffees = Number(text(params.demo));
    return {
      title: "Gracias por probarla",
      text: isCoffeeCount(coffees)
        ? `Con un pago real, acá me habrías invitado ${coffeesLabel(coffees)}. Como es una demo, no se cobró nada.`
        : "Es una demo: no se cobró nada.",
      level: 1,
    };
  }

  // The cookie is missing when the Mercado Pago app opens another browser.
  const orderId = (await cookies()).get(ORDER_COOKIE)?.value || text(params.order_id);
  const outcome = await findOutcome(orderId, token);
  switch (outcome.status) {
    case "approved":
      return {
        title: "Gracias por el café",
        text: `Tu pago de ${formatPesos(outcome.amount)} se acreditó. Me alegraste el día.`,
        level: 1,
      };
    case "pending":
      return {
        title: "Tu pago está en camino",
        text: `Mercado Pago está procesando los ${formatPesos(outcome.amount)}. Te avisan por mail cuando se acredite.`,
        level: 0.5,
      };
    case "rejected":
      return {
        title: "El pago no salió",
        text: "Mercado Pago lo rechazó y no se te cobró. Podés probar con otro medio de pago.",
        level: 0.12,
      };
    default:
      return {
        title: "No encontramos el pago",
        text: "Si lo dejaste por la mitad, no se te cobró. Si pagaste, fijate en tu cuenta de Mercado Pago.",
        level: 0.12,
      };
  }
}

async function Result({ search }: { search: Search }) {
  const view = await readResult(search);
  return (
    <>
      <Pour level={view.level} />
      <h1 className="max-w-4xl font-display text-[clamp(3rem,9vw,8rem)] font-bold leading-[0.95] tracking-tight">
        {view.title}
      </h1>
      <p className="mt-6 max-w-lg text-lg text-muted">{view.text}</p>
    </>
  );
}

export default function ResultPage({ searchParams }: PageProps<"/resultado">) {
  return (
    <main className="mx-auto flex min-h-svh max-w-[100rem] flex-col justify-center px-6 py-10 md:px-16">
      <Suspense fallback={<p className="text-lg text-muted">Revisando el pago...</p>}>
        <Result search={searchParams} />
      </Suspense>
      <Link
        href="/"
        className="mt-10 w-fit rounded-full bg-raspberry px-8 py-4 font-display font-bold text-white transition hover:bg-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cherry"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
