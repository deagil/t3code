// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { PreviewCard, PreviewCardPopup, PreviewCardTrigger } from "~/components/ui/preview-card";

export function Default() {
  return (
    <PreviewCard>
      <PreviewCardTrigger>Hover for preview</PreviewCardTrigger>
      <PreviewCardPopup>Thread preview</PreviewCardPopup>
    </PreviewCard>
  );
}
