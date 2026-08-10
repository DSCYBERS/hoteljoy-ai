import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Users, CalendarCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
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
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <p className="mb-4 inline-block rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Built for owners, managers, front desk, housekeeping, F&B, accounting & maintenance
          </p>
          <h1 className="mx-auto max-w-3xl text-5xl font-bold leading-tight md:text-6xl">
            The calm operating system for modern hotels.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Manage your team, rooms, guests and reservations from one thoughtfully designed workspace. Role-based access and audit logs, baked in.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg"><Link to="/auth">Open the dashboard</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/book">Book direct</Link></Button>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 md:grid-cols-3">
          {[
            { icon: Users, title: "Staff & roles", body: "8 built-in roles from Super Admin to Maintenance, with granular permissions." },
            { icon: CalendarCheck, title: "Reservations", body: "Track bookings across your rooms with clear statuses." },
            { icon: ShieldCheck, title: "Audit logs", body: "Every sensitive action is logged and searchable." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl border bg-card p-6 shadow-sm">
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
