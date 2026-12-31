// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { QRCodeSvg } from "~/components/ui/qr-code";

export function Default() {
  return <QRCodeSvg value="https://caret.local/pair" title="Pairing code" />;
}
