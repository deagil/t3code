import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

function GalleryUnavailable() {
  return null;
}

export const Route = createFileRoute("/dev/gallery/components/$name")({
  component: import.meta.env.DEV ? lazy(() => import("../gallery/detail")) : GalleryUnavailable,
});
