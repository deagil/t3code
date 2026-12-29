import { composerContextChanges } from "@t3tools/client-runtime/composer-context-changes";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { useNavigation } from "@react-navigation/native";
import { T, useGT } from "gt-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView } from "react-native";

import { ComposerSurface } from "../../components/ComposerSurface";
import { AppText as Text } from "../../components/ui/AppText";
import { useEnvironmentQuery } from "../../state/query";
import { vcsEnvironment } from "../../state/vcs";

export function ComposerContextRow(props: { readonly children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-2"
      contentContainerClassName="flex-row items-center gap-1.5 px-0.5"
    >
      {props.children}
    </ScrollView>
  );
}

export function ComposerContextChangesChip(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly cwd: string | null;
  readonly enabled: boolean;
}) {
  const gt = useGT();
  const navigation = useNavigation();
  const status = useEnvironmentQuery(
    props.enabled && props.cwd !== null
      ? vcsEnvironment.status({
          environmentId: props.environmentId,
          input: { cwd: props.cwd },
        })
      : null,
  );
  const changes = composerContextChanges(status.data);
  if (changes === null) return null;
  return (
    <ComposerContextRow>
      <ComposerSurface
        animateLayout={false}
        style={{ borderRadius: 18, borderCurve: "circular", overflow: "hidden" }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gt`Open Changes, ${{ additions: changes.insertions }} additions, ${{ deletions: changes.deletions }} deletions`}
          onPress={() => {
            navigation.navigate("ThreadReview", {
              environmentId: props.environmentId,
              threadId: props.threadId,
            });
          }}
          className="h-9 flex-row items-center gap-1.5 px-3"
        >
          <Text className="text-sm text-foreground">
            <T>Changes</T>
          </Text>
          <Text className="font-t3-medium text-sm tabular-nums text-adaptive-emerald-600-400">
            +{changes.insertions.toLocaleString()}
          </Text>
          <Text className="font-t3-medium text-sm tabular-nums text-danger-foreground">
            −{changes.deletions.toLocaleString()}
          </Text>
        </Pressable>
      </ComposerSurface>
    </ComposerContextRow>
  );
}
