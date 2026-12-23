# Invitame un café

Una página para que me inviten un café con Mercado Pago. La pantalla es la taza: se llena a medida que elegís más cafés.

Hecha con Next.js, TypeScript, Tailwind CSS y la API de Checkout Pro de Mercado Pago.

## Cómo funciona

1. Elegís la cantidad y, si querés, dejás tu nombre y un mensaje.
2. `POST /api/checkout` valida el pedido y crea la preferencia de pago en Mercado Pago.
3. Pagás en la página de Mercado Pago, así que esta app nunca ve los datos de la tarjeta.
4. Al volver, `/resultado` le pregunta a Mercado Pago cómo terminó el pago.

## Decisiones

- **El precio lo pone el servidor.** El navegador solo manda la cantidad, así nadie puede cambiar el monto.
- **El resultado se verifica.** Lo que dice la URL de vuelta se puede editar, por eso se consulta el pago en la API.
- **Modo demo.** Sin `MP_ACCESS_TOKEN` se puede hacer todo el recorrido sin cobrar.

## Correrlo

```bash
npm install
npm run dev
```

Para cobrar de verdad, copiá `.env.example` como `.env.local` y completá `MP_ACCESS_TOKEN`.

```bash
npm test      # validaciones, precio y estados del pago
npm run lint
npm run build
```

El precio de cada café está en `src/lib/coffee.ts`.
