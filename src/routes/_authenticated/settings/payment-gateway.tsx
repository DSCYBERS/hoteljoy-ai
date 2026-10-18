import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listGatewayCredentials,
  upsertGatewayCredentials,
  validateGatewayCredentials,
} from "@/lib/payment.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/settings/payment-gateway")({
  component: PaymentGatewaySettingsPage,
});

const GATEWAYS = ["razorpay", "stripe"] as const;
const ENVIRONMENTS = ["test", "live"] as const;

function PaymentGatewaySettingsPage() {
  const list = useServerFn(listGatewayCredentials);
  const upsert = useServerFn(upsertGatewayCredentials);
  const validate = useServerFn(validateGatewayCredentials);
  const qc = useQueryClient();

  const { data: credentials } = useQuery({
    queryKey: ["payment_gateway_credentials"],
    queryFn: () => list(),
  });

  const [form, setForm] = useState<any>({
    gateway: "razorpay",
    environment: "test",
    is_active: true,
  });

  const mut = useMutation({
    mutationFn: (d: any) => upsert({ data: d }),
    onSuccess: () => {
      toast.success("Gateway credentials saved");
      qc.invalidateQueries({ queryKey: ["payment_gateway_credentials"] });
      setForm({ gateway: "razorpay", environment: "test", is_active: true });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const valMut = useMutation({
    mutationFn: (d: any) => validate({ data: d }),
    onSuccess: (r: any) =>
      toast.success(r.ok ? "Credentials valid" : `Validation failed: ${r.message}`),
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Payment Gateway"
        description="Configure and test Razorpay / Stripe credentials. Secrets are encrypted at rest."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Credentials</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-1 h-4 w-4" /> Add credentials
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add gateway credentials</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    mut.mutate(form);
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <F l="Gateway">
                      <Select
                        value={form.gateway}
                        onValueChange={(v) => setForm({ ...form, gateway: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GATEWAYS.map((g) => (
                            <SelectItem key={g} value={g}>
                              {g}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </F>
                    <F l="Environment">
                      <Select
                        value={form.environment}
                        onValueChange={(v) => setForm({ ...form, environment: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ENVIRONMENTS.map((e) => (
                            <SelectItem key={e} value={e}>
                              {e}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </F>
                  </div>
                  <F l="Label">
                    <Input
                      value={form.label ?? ""}
                      onChange={(e) => setForm({ ...form, label: e.target.value })}
                      required
                    />
                  </F>
                  {form.gateway === "razorpay" ? (
                    <>
                      <F l="Key ID">
                        <Input
                          value={form.key_id ?? ""}
                          onChange={(e) => setForm({ ...form, key_id: e.target.value })}
                          required
                        />
                      </F>
                      <F l="Key Secret">
                        <Input
                          type="password"
                          value={form.key_secret ?? ""}
                          onChange={(e) => setForm({ ...form, key_secret: e.target.value })}
                          required
                        />
                      </F>
                      <F l="Webhook Secret">
                        <Input
                          type="password"
                          value={form.webhook_secret ?? ""}
                          onChange={(e) => setForm({ ...form, webhook_secret: e.target.value })}
                          required
                        />
                      </F>
                    </>
                  ) : (
                    <>
                      <F l="Secret Key">
                        <Input
                          type="password"
                          value={form.secret_key ?? ""}
                          onChange={(e) => setForm({ ...form, secret_key: e.target.value })}
                          required
                        />
                      </F>
                      <F l="Webhook Secret">
                        <Input
                          type="password"
                          value={form.webhook_secret ?? ""}
                          onChange={(e) => setForm({ ...form, webhook_secret: e.target.value })}
                          required
                        />
                      </F>
                    </>
                  )}
                  <DialogFooter>
                    <Button type="submit" disabled={mut.isPending}>
                      {mut.isPending ? "Saving…" : "Save credentials"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Gateway</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead>Hint</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(credentials ?? []).map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium capitalize">{c.gateway}</TableCell>
                    <TableCell className="text-muted-foreground">{c.environment}</TableCell>
                    <TableCell>{c.label}</TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {c.credential_hint}
                    </TableCell>
                    <TableCell>{c.is_active ? "Active" : "Inactive"}</TableCell>
                    <TableCell className="text-right"></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Test connection</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Validate the active credentials against the gateway API (no money moves).
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Select value={form.gateway} onValueChange={(v) => setForm({ ...form, gateway: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GATEWAYS.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={form.environment}
              onValueChange={(v) => setForm({ ...form, environment: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENVIRONMENTS.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => valMut.mutate({ gateway: form.gateway, environment: form.environment })}
            disabled={valMut.isPending}
          >
            {valMut.isPending ? "Validating…" : "Validate"}
          </Button>
        </section>
      </div>
    </div>
  );
}

function F({ l, children }: { l: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs">{l}</Label>
      {children}
    </div>
  );
}
