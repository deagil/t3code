import { createFileRoute, notFound } from "@tanstack/react-router";
import { lazy } from "react";

function GalleryUnavailable() {
  return null;
}

/**
 * Dev-only component gallery. Production builds answer not found and do not load src/gallery.
 */
export const Route = createFileRoute("/dev/gallery")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: import.meta.env.DEV ? lazy(() => import("../gallery/frame")) : GalleryUnavailable,
});
