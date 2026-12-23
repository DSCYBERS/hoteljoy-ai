import { createFileRoute } from "@tanstack/react-router";
import { RevenueCommandCenterPage } from "./dashboard.revenue";

export const Route = createFileRoute("/_authenticated/revenue/command")({
  component: RevenueCommandCenterPage,
});
