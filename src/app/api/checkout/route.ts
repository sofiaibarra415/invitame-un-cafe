import { parseOrder } from "@/lib/coffee";
import { accessToken, createCheckout } from "@/lib/mercadopago";

export async function POST(request: Request) {
  const parsed = parseOrder(await request.json().catch(() => null));
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  const token = accessToken();
  if (!token) {
    return Response.json({ url: `/resultado?demo=${parsed.order.coffees}` });
  }
  try {
    return Response.json({ url: await createCheckout(parsed.order, token) });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "No pudimos abrir Mercado Pago. Probá de nuevo en un momento." },
      { status: 502 },
    );
  }
}
