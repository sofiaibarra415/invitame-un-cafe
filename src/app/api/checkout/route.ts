import { cookies } from "next/headers";
import { parseOrder } from "@/lib/coffee";
import { accessToken, createCheckout, ORDER_COOKIE } from "@/lib/mercadopago";

export async function POST(request: Request) {
  const token = accessToken();
  const parsed = parseOrder(await request.json().catch(() => null), token !== null);
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  if (!token) {
    return Response.json({ url: `/resultado?demo=${parsed.order.coffees}` });
  }
  try {
    const { id, url } = await createCheckout(parsed.order, token);
    // "lax" so it is there when Mercado Pago sends the person back.
    (await cookies()).set(ORDER_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24,
    });
    return Response.json({ url });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "No pudimos abrir Mercado Pago. Probá de nuevo en un momento." },
      { status: 502 },
    );
  }
}
