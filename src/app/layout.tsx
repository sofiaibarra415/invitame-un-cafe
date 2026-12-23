import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const heading = Space_Grotesk({ variable: "--font-heading", subsets: ["latin"], weight: ["500", "700"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Invitame un café | Sofía Ibarra",
  description: "Si algo de lo que hice te sirvió, podés invitarme un café con Mercado Pago.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
