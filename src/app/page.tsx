import { InviteForm } from "@/components/InviteForm";
import { accessToken } from "@/lib/mercadopago";

export default function Home() {
  return (
    <main className="relative mx-auto flex min-h-svh max-w-[100rem] flex-col justify-center overflow-hidden px-6 py-10 md:px-16">
      <div className="relative z-10">
        <h1 className="max-w-xl font-display text-[clamp(3rem,7vw,6rem)] font-bold leading-[0.95] tracking-tight">
          Invitame un café
        </h1>
        <p className="mt-5 max-w-md text-muted">
          Soy Sofía, desarrolladora full stack. Si algo de lo que hice te sirvió, podés invitarme
          uno. O varios.
        </p>
      </div>
      <InviteForm demo={!accessToken()} />
      <footer className="relative z-10 mt-8 flex gap-6 text-sm text-muted">
        <a className="underline underline-offset-4 hover:text-ink" href="https://sofia-carolina-ibarra.vercel.app/">
          Mi portfolio
        </a>
        <a className="underline underline-offset-4 hover:text-ink" href="https://github.com/sofiaibarra415">
          GitHub
        </a>
      </footer>
    </main>
  );
}
