import { composerContextChanges } from "@t3tools/client-runtime/composer-context-changes";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { msg } from "gt-i18n";
import { Platform } from "nitro-ui-core";
import { LiquidGlassView } from "nitro-ui-glass";
import type { StackNavigationProp } from "nitro-ui-navigation";
import { Text, View } from "nitro-ui-renderer";

import { m, useMessages } from "../../i18n/messages.ts";
import type { DetailRoutes } from "../../routes.ts";
import { useOptionalAtomValue } from "../../state/optionalAtom.ts";
import { vcsEnvironment } from "../../state/vcs.ts";
import { Pressable } from "../../ui/Pressable.tsx";
import { useTheme } from "../../ui/theme.ts";

export function ComposerContextChangesChip(props: {
  readonly threadRef: ScopedThreadRef;
  readonly cwd: string | null;
  readonly enabled: boolean;
  readonly navigation: StackNavigationProp<DetailRoutes>;
}) {
  const theme = useTheme();
  const resolve = useMessages();
  const statusAtom =
    props.enabled && props.cwd !== null
      ? vcsEnvironment.status({
          environmentId: props.threadRef.environmentId,
          input: { cwd: props.cwd },
        })
      : null;
  const statusResult = useOptionalAtomValue(statusAtom);
  const status = statusResult === null ? null : AsyncResult.getOrElse(statusResult, () => null);
  const changes = composerContextChanges(status);
  if (changes === null) return null;
  const label = resolve(
    msg`Open Changes, ${{ additions: changes.insertions }} additions, ${{ deletions: changes.deletions }} deletions`,
  );
  return (
    <View layout={{ flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 2 }}>
      <View
        style={{
          cornerRadius: 18,
          ...(Platform.OS === "android"
            ? {
                background: theme.composerSurface,
                borderWidth: 1,
                borderColor: theme.composerBorder,
              }
            : {
                boxShadow: [
                  { offsetX: 0, offsetY: 6, blurRadius: 28, color: theme.composerShadow },
                ],
              }),
        }}
      >
        <View style={{ cornerRadius: 18 }} layout={{ overflow: "hidden" }}>
          {Platform.OS === "android" ? null : (
            <LiquidGlassView
              interactive={false}
              isUserInteractionEnabled={false}
              style={{ cornerRadius: 18 }}
              layout={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
            />
          )}
          <Pressable
            accessibilityTitle={label}
            onPress={() => {
              props.navigation.push("ThreadReview", {
                environmentId: props.threadRef.environmentId,
                threadId: props.threadRef.threadId,
              });
            }}
            layout={{
              height: 36,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingLeft: 12,
              paddingRight: 12,
            }}
          >
            <Text fontSize={13} color={theme.foreground}>
              {m(msg("Changes"))}
            </Text>
            <Text fontSize={13} fontWeight="medium" color={theme.online}>
              {`+${changes.insertions.toLocaleString()}`}
            </Text>
            <Text fontSize={13} fontWeight="medium" color={theme.danger}>
              {`−${changes.deletions.toLocaleString()}`}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
