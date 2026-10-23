import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { Building2, Users, CalendarCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

// The 3D hero scene is browser-only: the lazy import below only executes on the
// client (the mounted gate never renders it during SSR), so the R3F/Three
// modules never enter the server graph.
const HeroScene = lazy(() => import("@/components/hero/hero-scene"));

function HeroCanvas() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <HeroScene />
    </Suspense>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Hotel OS — The calm operating system for modern hotels" },
      {
        name: "description",
        content:
          "Run rooms, guests, reservations, billing and OTA channels from one beautifully designed hotel operating system, with role-based access and audit logs built in.",
      },
      { property: "og:title", content: "AI Hotel OS — The calm operating system for modern hotels" },
      {
        property: "og:description",
        content:
          "Manage your team, rooms, guests and reservations from one thoughtfully designed workspace. Role-based access and audit logs, baked in.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold">AI Hotel OS</span>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="ghost"><Link to="/book">Book a room</Link></Button>
            <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
            <Button asChild><Link to="/auth">Get started</Link></Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0" aria-hidden>
            <HeroCanvas />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/10" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-6 pb-28 pt-20 md:pt-28">
            <div className="glass-panel mx-auto max-w-3xl rounded-2xl p-8 text-center md:p-12">
              <p className="mb-4 inline-block rounded-full border border-border/60 bg-secondary/70 px-3 py-1 text-xs font-medium text-secondary-foreground">
                Built for owners, managers, front desk, housekeeping, F&B, accounting & maintenance
              </p>
              <h1 className="text-4xl font-bold leading-tight md:text-6xl">
                The calm operating system for modern hotels.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
                Manage your team, rooms, guests and reservations from one thoughtfully designed workspace. Role-based access and audit logs, baked in.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg"><Link to="/auth">Open the dashboard</Link></Button>
                <Button asChild size="lg" variant="outline"><Link to="/book">Book direct</Link></Button>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 md:grid-cols-3">
          {[
            { icon: Users, title: "Staff & roles", body: "8 built-in roles from Super Admin to Maintenance, with granular permissions." },
            { icon: CalendarCheck, title: "Reservations", body: "Track bookings across your rooms with clear statuses." },
            { icon: ShieldCheck, title: "Audit logs", body: "Every sensitive action is logged and searchable." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass-panel rounded-xl p-6">
              <div className="mb-3 inline-flex rounded-lg bg-secondary p-2 text-primary"><Icon className="h-5 w-5" /></div>
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} AI Hotel OS
      </footer>
    </div>
  );
}
