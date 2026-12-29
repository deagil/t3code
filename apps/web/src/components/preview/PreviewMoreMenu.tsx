import type { DesktopPreviewColorScheme } from "@t3tools/contracts/ipc";
import {
  PREVIEW_VIEWPORT_DEVICE_PRESETS,
  type PreviewViewportDevicePresetId,
} from "@t3tools/shared/previewViewport";
import { msg, T, useGT, useMessages, Var, type Msg } from "gt-react";
import { Cog, Minus, Plus as PlusIcon, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { useBrowserViewportPresetsStore } from "~/browser/browserViewportPresetsStore";
import { usePrettyCaptureStore } from "~/browser/prettyCaptureStore";
import { Button } from "~/components/ui/button";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuShortcut,
  MenuRadioGroup,
  MenuRadioItem,
  MenuGroup,
  MenuGroupLabel,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "~/components/ui/menu";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";

import { preloadThreadPreviewMiniPlayer } from "./ThreadPreviewMiniPlayerHost";
import { PrettyCaptureSettings } from "./PrettyCaptureSettings";

const COLOR_SCHEME_OPTIONS: ReadonlyArray<{
  value: DesktopPreviewColorScheme;
  label: string | Msg;
}> = [
  { value: "system", label: msg({ context: "color scheme" })`System` },
  { value: "light", label: msg({ context: "color scheme" })`Light` },
  { value: "dark", label: msg({ context: "color scheme" })`Dark` },
];

export interface PreviewMoreMenuActions {
  readonly hardReload: () => void;
  readonly setColorScheme: (colorScheme: DesktopPreviewColorScheme) => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly resetZoom: () => void;
  readonly clearCookies: () => void;
  readonly clearCache: () => void;
  readonly openDevTools?: () => void;
  readonly toggleNativePictureInPicture?: () => void;
  readonly openMiniPreview?: () => void;
  readonly miniPreviewOpen?: boolean;
  readonly miniPreviewDisabled?: boolean;
  readonly find?: () => void;
}

interface Props {
  enabled: boolean;
  actions: PreviewMoreMenuActions;
  zoomFactor: number;
  colorScheme: DesktopPreviewColorScheme;
  deviceToolbarVisible: boolean;
  onToggleDeviceToolbar: () => void;
  nativePictureInPicture: boolean;
  profileLabel: ReactNode;
  findShortcutLabel?: string | null;
  move?: { readonly label: string; readonly onMove: () => void };
  prettyCapture?: {
    readonly capturePage: () => Promise<Uint8Array>;
    readonly onError: (error: unknown) => void;
  };
}

const MenuTriggerButton = () => {
  const gt = useGT();
  return (
    <SharedTooltipTrigger
      render={
        <MenuTrigger
          render={<Button variant="ghost" size="icon-xs" type="button" aria-label={gt`Settings`} />}
        />
      }
      label={
        <>
          <T>Settings</T>
        </>
      }
    >
      <Cog />
    </SharedTooltipTrigger>
  );
};

export function PreviewMoreMenu({
  enabled,
  actions,
  zoomFactor,
  colorScheme,
  deviceToolbarVisible,
  onToggleDeviceToolbar,
  nativePictureInPicture,
  profileLabel,
  findShortcutLabel,
  move,
  prettyCapture,
}: Props) {
  const gt = useGT();
  const m = useMessages();
  const prettyCaptureEnabled = usePrettyCaptureStore((state) => state.enabled);
  const setPrettyCaptureEnabled = usePrettyCaptureStore((state) => state.setEnabled);
  const enabledPresetIds = useBrowserViewportPresetsStore((state) => state.enabledIds);
  const setPresetEnabled = useBrowserViewportPresetsStore((state) => state.setEnabled);
  const presetLabels = {
    phone: gt`Phone`,
    tablet: gt`Tablet`,
    laptop: gt`Laptop`,
    "4k": gt`4K`,
  } as const satisfies Record<PreviewViewportDevicePresetId, string>;
  const zoomLabel = `${Math.round(zoomFactor * 100)}%`;
  const disabled = !enabled;
  return (
    <Menu>
      <MenuTriggerButton />
      {/* Refocusing the trigger after a pointer close keeps the address-bar actions visible. */}
      <MenuPopup align="end" sideOffset={6} finalFocus={(closeType) => closeType === "keyboard"}>
        {actions.find ? (
          <MenuItem onClick={actions.find} disabled={disabled}>
            <T>Find on page</T>
            {findShortcutLabel ? <MenuShortcut>{findShortcutLabel}</MenuShortcut> : null}
          </MenuItem>
        ) : null}
        <MenuItem onClick={actions.hardReload} disabled={disabled}>
          <T>Hard reload</T>
        </MenuItem>
        {actions.openDevTools ? (
          <MenuItem onClick={actions.openDevTools} disabled={disabled}>
            <T>Toggle DevTools</T>
          </MenuItem>
        ) : null}
        {actions.openMiniPreview ? (
          <MenuItem
            onClick={actions.openMiniPreview}
            disabled={disabled || actions.miniPreviewDisabled}
            onPointerEnter={
              disabled || actions.miniPreviewDisabled ? undefined : preloadThreadPreviewMiniPlayer
            }
            onFocus={
              disabled || actions.miniPreviewDisabled ? undefined : preloadThreadPreviewMiniPlayer
            }
          >
            {actions.miniPreviewOpen ? gt`Close Mini-Preview` : gt`Open in Mini-Preview`}
          </MenuItem>
        ) : null}
        {actions.toggleNativePictureInPicture ? (
          <MenuItem onClick={actions.toggleNativePictureInPicture} disabled={disabled}>
            {nativePictureInPicture
              ? gt`Close separate preview window`
              : gt`Open separate preview window`}
          </MenuItem>
        ) : null}
        {move ? <MenuItem onClick={move.onMove}>{move.label}</MenuItem> : null}
        <MenuItem onClick={onToggleDeviceToolbar} disabled={disabled}>
          {deviceToolbarVisible ? gt`Hide device toolbar` : gt`Show device toolbar`}
        </MenuItem>
        <MenuSub>
          <MenuSubTrigger disabled={disabled}>
            <T>Browser presets</T>
          </MenuSubTrigger>
          <MenuSubPopup>
            {PREVIEW_VIEWPORT_DEVICE_PRESETS.map((preset) => (
              <MenuCheckboxItem
                key={preset.id}
                checked={enabledPresetIds.includes(preset.id)}
                closeOnClick={false}
                disabled={disabled}
                onCheckedChange={(checked) => setPresetEnabled(preset.id, checked === true)}
              >
                {presetLabels[preset.id]}
              </MenuCheckboxItem>
            ))}
          </MenuSubPopup>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger disabled={disabled}>
            <T>Appearance</T>
          </MenuSubTrigger>
          <MenuSubPopup>
            <MenuRadioGroup
              value={colorScheme}
              onValueChange={(value) => actions.setColorScheme(value as DesktopPreviewColorScheme)}
            >
              {COLOR_SCHEME_OPTIONS.map((option) => (
                <MenuRadioItem key={option.value} value={option.value}>
                  {m(option.label)}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuSubPopup>
        </MenuSub>
        {prettyCapture ? (
          <>
            <MenuSeparator />
            <MenuCheckboxItem
              checked={prettyCaptureEnabled}
              closeOnClick={false}
              disabled={disabled}
              onCheckedChange={setPrettyCaptureEnabled}
              variant="switch"
            >
              <T>Pretty Capture</T>
            </MenuCheckboxItem>
            <MenuSub>
              <MenuSubTrigger disabled={disabled}>
                <T>Pretty Capture Settings</T>
              </MenuSubTrigger>
              <MenuSubPopup className="w-80">
                <PrettyCaptureSettings
                  capturePage={prettyCapture.capturePage}
                  onError={prettyCapture.onError}
                />
              </MenuSubPopup>
            </MenuSub>
          </>
        ) : null}
        <MenuSeparator />
        <MenuItem
          closeOnClick={false}
          onClick={(event: React.MouseEvent) => event.preventDefault()}
          className="justify-between"
          disabled={disabled}
        >
          <span>
            <T>Zoom</T>
          </span>
          <span className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-xs"
              type="button"
              onClick={actions.zoomOut}
              aria-label={gt`Zoom out`}
              disabled={disabled}
            >
              <Minus />
            </Button>
            <span className="min-w-12 text-center text-xs tabular-nums text-muted-foreground">
              {zoomLabel}
            </span>
            <Button
              variant="outline"
              size="icon-xs"
              type="button"
              onClick={actions.zoomIn}
              aria-label={gt`Zoom in`}
              disabled={disabled}
            >
              <PlusIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              type="button"
              onClick={actions.resetZoom}
              aria-label={gt`Reset zoom`}
              disabled={disabled}
            >
              <RotateCcw />
            </Button>
          </span>
        </MenuItem>
        <MenuSeparator />
        <MenuGroup>
          {profileLabel ? (
            <MenuGroupLabel className="max-w-64">
              <span className="block wrap-anywhere">
                <T>
                  Profile: <Var>{profileLabel}</Var>
                </T>
              </span>
            </MenuGroupLabel>
          ) : null}
          <MenuItem onClick={actions.clearCookies}>
            <T>Clear cookies</T>
          </MenuItem>
          <MenuItem onClick={actions.clearCache}>
            <T>Clear cache</T>
          </MenuItem>
        </MenuGroup>
      </MenuPopup>
    </Menu>
  );
}
