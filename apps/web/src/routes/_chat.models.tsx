import { createFileRoute } from "@tanstack/react-router";

import { ModelsPage } from "../components/models/ModelsPage";

export const Route = createFileRoute("/_chat/models")({
  validateSearch: (search: Record<string, unknown>): { composer?: string } =>
    typeof search.composer === "string" ? { composer: search.composer } : {},
  component: ModelsPage,
});
