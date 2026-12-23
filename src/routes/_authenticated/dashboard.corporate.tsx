import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { corporateDashboard } from "@/lib/reports.functions";
import { PageHeader } from "@/components/page-header";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard/corporate")({
  component: CorporateKpiPage,
});

function inr(n: number) { return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }

export function CorporateKpiPage() {
  const fn = useServerFn(corporateDashboard);
  const { data } = useQuery({ queryKey: ["corp-dashboard"], queryFn: () => fn() });

  return (
    <div>
        <PageHeader title="Corporate KPIs" description="Corporate revenue, GST, outstanding balances and client performance." />

      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Kpi label="Corporate MTD" value={inr(data?.mtdCorporate ?? 0)} />
        <Kpi label="GST MTD" value={inr(data?.mtdGst ?? 0)} />
        <Kpi label="Corporate outstanding" value={inr(data?.outstanding ?? 0)} accent={(data?.outstanding ?? 0) > 0 ? "warn" : undefined} />
        <Kpi label="Corporate invoices" value={String(data?.corpInvoiceCount ?? 0)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-6">
          <h3 className="font-display text-lg font-semibold mb-4">Corporate revenue — last 30 days</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={data?.trend ?? []}>
                <defs>
                  <linearGradient id="corp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" fontSize={11} />
                <YAxis fontSize={11} tickFormatter={(v) => inr(v)} />
                <Tooltip formatter={(v: any) => inr(Number(v))} />
                <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" fill="url(#corp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <h3 className="font-display text-lg font-semibold mb-4">Top clients</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data?.topClients ?? []} layout="vertical">
                <XAxis type="number" fontSize={11} tickFormatter={(v) => inr(v)} />
                <YAxis type="category" dataKey="name" fontSize={11} width={120} />
                <Tooltip formatter={(v: any) => inr(Number(v))} />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

const CorpDashPage = CorporateKpiPage;
export { CorpDashPage };

function Kpi({ label, value, accent }: { label: string; value: string; accent?: "warn" }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${accent === "warn" ? "text-amber-500" : ""}`}>{value}</div>
    </div>
  );
}
