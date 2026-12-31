import type { HTMLAttributes, ImgHTMLAttributes } from "react";

import caretLockupLargeDark from "./assets/caret-lockup-large-dark.svg";
import caretLockupLargeLight from "./assets/caret-lockup-large-light.svg";
import caretSilhouetteColour from "./assets/caret-silhouette-colour.svg";
import caretSilhouettePaper from "./assets/caret-silhouette-colour-paper-tile.svg";

type MarkProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">;

/** Small placements: colour silhouette tile. Brand rules drop the wordmark below 24px. */
export function CaretGlyph(props: MarkProps) {
  return (
    <img
      alt=""
      {...props}
      src={caretSilhouetteColour}
      className={["rounded-[22%]", props.className].filter(Boolean).join(" ")}
    />
  );
}

export function CaretGlyphOnPaper(props: MarkProps) {
  return (
    <img
      alt=""
      {...props}
      src={caretSilhouettePaper}
      className={["rounded-[22%]", props.className].filter(Boolean).join(" ")}
    />
  );
}

/** The only serif in the app: the Caret wordmark in the threads/sidebar header. */
export function CaretWordmark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={["caret-wordmark text-[1.35rem] leading-none", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      Caret
    </span>
  );
}

/** Horizontal lockup for placements with room, such as Welcome and standalone pages. */
export function CaretLockup(props: MarkProps) {
  return (
    <span className={["inline-flex items-center", props.className].filter(Boolean).join(" ")}>
      <img alt="" src={caretLockupLargeLight} className="h-full w-auto dark:hidden" />
      <img alt="" src={caretLockupLargeDark} className="hidden h-full w-auto dark:block" />
    </span>
  );
}
