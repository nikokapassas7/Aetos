import { BrandLockup, BrandMark } from "@/components/brand-mark";

const swatches = [
  { name: "Cobalt", value: "#3D6BF0", className: "bg-[#3D6BF0]" },
  { name: "Brand ink", value: "#0A0F1E", className: "bg-[#0A0F1E]" },
  { name: "Night ground", value: "#05070E", className: "bg-[#05070E]" },
  { name: "Cool light", value: "#F5F7FB", className: "bg-[#F5F7FB]" },
];

export default function BrandPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-14 text-foreground sm:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between">
          <BrandLockup />
          <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">
            Brand foundation · 01
          </span>
        </header>

        <section className="relative mt-14 overflow-hidden rounded-[2rem] bg-[#05070E] px-8 py-14 text-white sm:px-14 sm:py-20">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,7,14,0.97)_0%,rgba(5,7,14,0.82)_48%,rgba(5,7,14,0.22)_100%)]" />
          <div className="absolute inset-0 bg-[url('/brand/aurora-hero.jpg')] bg-cover bg-[position:70%_55%] opacity-70" />
          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/[0.07] px-4 py-2">
              <BrandMark className="size-6 brightness-0 invert" title="" />
              <span className="text-xs font-medium tracking-wide text-white/85">
                Aetos Engineering Solutions
              </span>
            </div>
            <h1 className="mt-10 max-w-xl text-5xl leading-[1.04] font-semibold tracking-[-0.065em] sm:text-7xl">
              The current answer, with its source.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-white/75 sm:text-lg">
              The MEP project record: current equipment and specifications by
              room and system, each value tied to the document it came from.
            </p>
            <div className="mt-9 flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-white/75 uppercase">
              <span className="h-px w-8 bg-[#8FB0FF]" /> Aetos Engineering
              Solutions
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-10 border-b border-border pb-12 md:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              Identity
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Built for steady fieldwork.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              The supplied eagle-head mark gives Aetos a distinctive, compact
              signature. Cobalt provides a precise action accent; near-black,
              cool whites, and silver keep dense engineering work calm and
              readable.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex min-h-32 items-center justify-center rounded-2xl border border-border bg-card">
              <BrandLockup />
            </div>
            <div className="flex min-h-32 items-center justify-center rounded-2xl bg-[#123F70]">
              <BrandLockup className="[&_span]:text-white" />
            </div>
            <div className="flex min-h-32 items-center justify-center rounded-2xl border border-border bg-card">
              <BrandMark className="size-14 text-primary" />
            </div>
            <div className="flex min-h-32 items-center justify-center rounded-2xl bg-[#123F70]">
              <BrandMark className="size-14 text-white" />
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                Palette
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                Calm, clear, dependable.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">
              Cobalt marks brand actions. Status colors stay reserved for visit
              meaning; the aurora appears only in focused brand moments.
            </p>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {swatches.map((swatch) => (
              <div
                key={swatch.name}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className={`h-20 ${swatch.className}`} />
                <div className="flex items-center justify-between p-4">
                  <span className="text-sm font-medium">{swatch.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {swatch.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>Aetos Flow · MEP project record</span>
          <span>Aetos Engineering Solutions</span>
        </footer>
      </div>
    </main>
  );
}
