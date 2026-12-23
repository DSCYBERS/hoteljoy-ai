import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/guest/v2")({
  component: () => <Navigate to="/guest" replace />,
});
