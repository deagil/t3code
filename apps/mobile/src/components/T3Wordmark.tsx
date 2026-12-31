import { Image } from "react-native";

/** Internal name kept; the mark is Caret's silhouette tile. */
export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: unknown;
  readonly colorClassName?: string;
}) {
  return (
    <Image
      accessibilityLabel="Caret"
      source={require("../../assets/caret-silhouette.png")}
      style={{ height: props.height, width: props.height, borderRadius: props.height * 0.22 }}
    />
  );
}
