import { createFileRoute } from "@tanstack/react-router";
import { CorporateKpiPage } from "./dashboard.corporate";

export const Route = createFileRoute("/_authenticated/corporate/kpis")({
  component: CorporateKpiPage,
});
