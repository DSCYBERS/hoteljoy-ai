import { createFileRoute } from "@tanstack/react-router";
import { OperationsCommandCenterPage } from "./dashboard.operations";

export const Route = createFileRoute("/_authenticated/operations/command")({
  component: OperationsCommandCenterPage,
});
