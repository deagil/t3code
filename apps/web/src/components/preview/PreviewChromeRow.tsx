import type { PreviewViewportSetting } from "@t3tools/contracts/preview";
import {
  PREVIEW_VIEWPORT_QUICK_SIZES,
  isPreviewViewportDevicePresetId,
  previewViewportQuickSizeId,
  type PreviewViewportQuickSizeId,
} from "@t3tools/shared/previewViewport";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckIcon,
  ExternalLink,
  Laptop,
  LinkIcon,
  Maximize,
  Monitor,
  MousePointerClick,
  PictureInPicture2,
  Smartphone,
  Tablet,
} from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useRef,
  useState,
} from "react";
import { T, useGT, useMessages } from "gt-react";

import { RefreshIcon } from "~/components/ui/refresh-icon";
import { Button } from "~/components/ui/button";
import { InputGroup, InputGroupInput } from "~/components/ui/input-group";
import { Tooltip, TooltipTrigger } from "~/components/ui/tooltip";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { Toggle, ToggleGroup } from "~/components/ui/toggle-group";
import { showAnchoredCopyErrorToast } from "~/components/ui/anchoredCopyToast";
import { useBrowserViewportPresetsStore } from "~/browser/browserViewportPresetsStore";
import { useCopyToClipboard } from "~/hooks/useCopyToClipboard";
import { cn } from "~/lib/utils";
import { preloadThreadPreviewMiniPlayer } from "./ThreadPreviewMiniPlayerHost";

interface Props {
  url: string;
  title?: string | undefined;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  refreshDisabled: boolean;
  inputDisabled?: boolean | undefined;
  /** Owned by the caller so its shortcut handler can focus the address bar directly. */
  urlInputRef: RefObject<HTMLInputElement | null>;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  onStopLoading: () => void;
  onSubmit: (url: string) => void;
  onOpenInBrowser?: (() => void) | undefined;
  onCapture?: ((record: boolean) => void) | undefined;
  captureDisabled?: boolean | undefined;
  recording?: boolean | undefined;
  onPictureInPicture?: (() => void) | undefined;
  pictureInPicture?: boolean | undefined;
  pictureInPictureDisabled?: boolean | undefined;
  onPickElement?: (() => void) | undefined;
  pickActive?: boolean | undefined;
  pickDisabled?: boolean | undefined;
  pickDisabledReason?: string | undefined;
  viewport?: PreviewViewportSetting | undefined;
  onViewportChange?: ((setting: PreviewViewportSetting) => void) | undefined;
  viewportDisabled?: boolean | undefined;
  addressActions?: ReactNode;
  leadingActions?: ReactNode;
  controlAction?: ReactNode;
}

const NOOP = () => {};

function previewAddressParts(url: string): { readonly root: string; readonly rest: string } {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      const rest = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      return { root: parsed.host, rest: rest === "/" ? "" : rest };
    }
    if (parsed.protocol === "file:") {
      return { root: parsed.pathname || url, rest: parsed.search + parsed.hash };
    }
  } catch {
    // Search text and incomplete drafts stay as typed.
  }
  return { root: url, rest: "" };
}

const QUICK_SIZE_ICONS = {
  fill: Maximize,
  phone: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  "4k": Monitor,
} as const;

function PreviewViewportSizeToggle({
  viewport,
  disabled,
  onChange,
}: {
  readonly viewport: PreviewViewportSetting;
  readonly disabled?: boolean | undefined;
  readonly onChange: (setting: PreviewViewportSetting) => void;
}) {
  const gt = useGT();
  const enabledIds = useBrowserViewportPresetsStore((state) => state.enabledIds);
  const selected = previewViewportQuickSizeId(viewport);
  const labels = {
    fill: gt`Fill preview pane`,
    phone: gt`Phone`,
    tablet: gt`Tablet`,
    laptop: gt`Laptop`,
    "4k": gt`4K`,
  } as const satisfies Record<PreviewViewportQuickSizeId, string>;
  const visibleSizes = PREVIEW_VIEWPORT_QUICK_SIZES.filter(
    (size) =>
      size.id === "fill" ||
      (isPreviewViewportDevicePresetId(size.id) && enabledIds.includes(size.id)),
  );
  const selectedVisible =
    selected !== null && visibleSizes.some((size) => size.id === selected) ? selected : null;

  return (
    <ToggleGroup
      aria-label={gt`Preview size`}
      disabled={disabled}
      size="xs"
      value={selectedVisible === null ? [] : [selectedVisible]}
      variant="segmented-accent"
      onValueChange={(values) => {
        const next = PREVIEW_VIEWPORT_QUICK_SIZES.find((size) => size.id === values[0]);
        if (next) onChange(next.setting);
      }}
    >
      {visibleSizes.map((size) => {
        const Icon = QUICK_SIZE_ICONS[size.id];
        return (
          <SharedTooltipTrigger
            key={size.id}
            render={<Toggle aria-label={labels[size.id]} value={size.id} />}
            label={labels[size.id]}
          >
            <Icon />
          </SharedTooltipTrigger>
        );
      })}
    </ToggleGroup>
  );
}

function CopyPreviewUrlButton({ url }: { readonly url: string }) {
  const gt = useGT();
  const m = useMessages();
  const ref = useRef<HTMLButtonElement>(null);
  const { copyToClipboard, isCopied } = useCopyToClipboard<void>({
    onError: (error) => showAnchoredCopyErrorToast(ref, error, m),
  });

  return (
    <SharedTooltipTrigger
      render={
        <Button
          ref={ref}
          variant="ghost"
          size="icon-xs"
          type="button"
          aria-label={isCopied ? gt`Copied` : gt`Copy URL`}
          disabled={url.length === 0}
          onClick={() => copyToClipboard(url, undefined)}
        />
      }
      label={isCopied ? gt`Copied` : gt`Copy URL`}
    >
      {isCopied ? <CheckIcon className="text-success" /> : <LinkIcon />}
    </SharedTooltipTrigger>
  );
}

export function PreviewChromeRow({
  url,
  title,
  loading,
  canGoBack,
  canGoForward,
  refreshDisabled,
  inputDisabled,
  urlInputRef: inputRef,
  onBack,
  onForward,
  onRefresh,
  onStopLoading,
  onSubmit,
  onOpenInBrowser,
  onCapture,
  captureDisabled,
  recording,
  onPictureInPicture,
  pictureInPicture,
  pictureInPictureDisabled,
  onPickElement,
  pickActive,
  pickDisabled,
  pickDisabledReason,
  viewport,
  onViewportChange,
  viewportDisabled,
  addressActions,
  leadingActions,
  controlAction,
}: Props) {
  const gt = useGT();
  const [draft, setDraft] = useState(url);
  const [inputFocused, setInputFocused] = useState(false);
  const address = previewAddressParts(url);
  const pageTitle = title?.trim() ?? "";
  const showAddressDisplay = url.length > 0 && !inputFocused;

  const submit = (event?: FormEvent | KeyboardEvent) => {
    event?.preventDefault();
    const next = draft.trim();
    if (next.length === 0) return;
    onSubmit(next);
    inputRef.current?.blur();
  };

  return (
    <div className="relative">
      <form
        onSubmit={submit}
        className="flex h-10 min-h-10 shrink-0 items-center gap-1 bg-background px-2 transition-[background-color,color] duration-200"
        data-surface-subheader
      >
        <div className="flex items-center gap-0.5" role="group" aria-label={gt`Navigation`}>
          <SharedTooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={canGoBack ? onBack : NOOP}
                disabled={!canGoBack}
                aria-label={gt({ context: "browser navigation" })`Back`}
                type="button"
              />
            }
            label={
              <>
                <T context="browser navigation">Back</T>
              </>
            }
          >
            <ArrowLeft />
          </SharedTooltipTrigger>
          <SharedTooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={canGoForward ? onForward : NOOP}
                disabled={!canGoForward}
                aria-label={gt({ context: "browser navigation" })`Forward`}
                type="button"
              />
            }
            label={
              <>
                <T context="browser navigation">Forward</T>
              </>
            }
          >
            <ArrowRight />
          </SharedTooltipTrigger>
          <SharedTooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={refreshDisabled ? NOOP : loading ? onStopLoading : onRefresh}
                disabled={refreshDisabled}
                aria-label={loading ? gt({ context: "stop loading the page" })`Stop` : gt`Refresh`}
                type="button"
              />
            }
            label={loading ? gt({ context: "stop loading the page" })`Stop` : gt`Refresh`}
          >
            <RefreshIcon refreshing={loading} />
          </SharedTooltipTrigger>
        </div>

        {leadingActions}

        <div
          className={cn(
            "group/address relative min-w-0 flex-1 rounded-(--control-radius) pe-0 transition-colors hover:bg-accent has-[[data-preview-url-input]:focus]:bg-accent has-[:focus-visible]:bg-accent has-[[data-slot=menu-trigger][aria-expanded=true]]:bg-accent",
            url.length > 0
              ? onOpenInBrowser
                ? "hover:pe-20 has-[[data-preview-url-input]:focus]:pe-20 has-[:focus-visible]:pe-20 has-[[data-slot=menu-trigger][aria-expanded=true]]:pe-20 any-pointer-coarse:pe-20"
                : "hover:pe-14 has-[[data-preview-url-input]:focus]:pe-14 has-[:focus-visible]:pe-14 has-[[data-slot=menu-trigger][aria-expanded=true]]:pe-14 any-pointer-coarse:pe-14"
              : "hover:pe-8 has-[[data-preview-url-input]:focus]:pe-8 has-[:focus-visible]:pe-8 has-[[data-slot=menu-trigger][aria-expanded=true]]:pe-8 any-pointer-coarse:pe-8",
          )}
        >
          <InputGroup variant="ghost" className="h-7">
            <Tooltip>
              <TooltipTrigger
                render={
                  <InputGroupInput
                    ref={inputRef}
                    value={inputFocused ? draft : url}
                    onChange={(event) => setDraft(event.target.value)}
                    onFocus={() => {
                      setDraft(url);
                      setInputFocused(true);
                      queueMicrotask(() => inputRef.current?.select());
                    }}
                    onBlur={() => {
                      setInputFocused(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing || event.keyCode === 229) {
                        // A trusted Enter would still submit the form implicitly.
                        if (event.key === "Enter") event.preventDefault();
                        if (event.key === "Escape") event.stopPropagation();
                        return;
                      }
                      if (event.key === "Enter") submit(event);
                      if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        setDraft(url);
                        inputRef.current?.blur();
                      }
                    }}
                    placeholder={gt`Search or enter URL`}
                    aria-label={gt`Search or enter URL`}
                    data-workspace-focus-default
                    spellCheck={false}
                    disabled={inputDisabled}
                    data-preview-url-input
                    size="sm"
                  />
                }
              />
            </Tooltip>
          </InputGroup>
          {showAddressDisplay ? (
            <div
              aria-hidden
              dir="ltr"
              className={cn(
                "pointer-events-none absolute inset-0 flex min-w-0 items-center overflow-hidden rounded-[inherit] bg-background pe-2.5 ps-2.5 text-base sm:text-sm",
                url.length > 0
                  ? "group-hover/address:pe-14 group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:pe-14 any-pointer-coarse:pe-14"
                  : null,
              )}
            >
              <div className="absolute inset-0 rounded-[inherit] bg-accent opacity-0 group-hover/address:opacity-100 group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:opacity-100" />
              <span className="relative max-w-full shrink-0 truncate text-foreground">
                {address.root}
              </span>
              {pageTitle.length > 0 ? (
                <>
                  <span className="relative shrink-0 px-1 text-muted-foreground group-hover/address:hidden group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:hidden any-pointer-coarse:hidden">
                    /
                  </span>
                  <span className="relative min-w-0 truncate text-muted-foreground group-hover/address:hidden group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:hidden any-pointer-coarse:hidden">
                    <bdi>{pageTitle}</bdi>
                  </span>
                </>
              ) : null}
              {address.rest.length > 0 ? (
                <span className="relative hidden min-w-0 truncate text-muted-foreground group-hover/address:inline group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:inline any-pointer-coarse:inline">
                  {address.rest}
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-y-0 end-0.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/address:pointer-events-auto group-hover/address:opacity-100 group-has-[[data-preview-url-input]:focus]/address:pointer-events-auto group-has-[[data-preview-url-input]:focus]/address:opacity-100 group-has-[:focus-visible]/address:pointer-events-auto group-has-[:focus-visible]/address:opacity-100 group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:pointer-events-auto group-has-[[data-slot=menu-trigger][aria-expanded=true]]/address:opacity-100 any-pointer-coarse:pointer-events-auto any-pointer-coarse:opacity-100 [&_button:hover]:bg-background [&_button:focus-visible]:bg-background [&_button[aria-expanded=true]]:bg-background">
            {onOpenInBrowser && !inputFocused ? (
              <SharedTooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={onOpenInBrowser}
                    aria-label={gt`Open in system browser`}
                    type="button"
                  />
                }
                label={gt`Open in system browser`}
              >
                <ExternalLink />
              </SharedTooltipTrigger>
            ) : null}
            {url.length > 0 ? <CopyPreviewUrlButton url={url} /> : null}
            {addressActions}
          </div>
        </div>

        {onPickElement ? (
          <SharedTooltipTrigger
            render={
              <Button
                variant={pickActive ? "secondary" : "ghost"}
                size="icon-xs"
                onClick={pickDisabled ? undefined : onPickElement}
                aria-disabled={pickDisabled || undefined}
                aria-description={
                  pickDisabled && pickDisabledReason ? pickDisabledReason : undefined
                }
                aria-label={pickActive ? gt`Cancel annotation` : gt`Annotate preview`}
                aria-pressed={pickActive ? "true" : "false"}
                type="button"
              />
            }
            label={
              pickDisabled && pickDisabledReason
                ? pickDisabledReason
                : pickActive
                  ? gt`Cancel annotation (Esc)`
                  : gt`Annotate elements, regions, and drawings`
            }
          >
            <MousePointerClick className={cn(pickActive && "text-primary")} />
          </SharedTooltipTrigger>
        ) : null}
        {onCapture ? (
          <SharedTooltipTrigger
            render={
              <Button
                variant={recording ? "secondary" : "ghost"}
                size="icon-xs"
                onClick={(event) => onCapture(event.shiftKey)}
                aria-label={recording ? gt`Stop recording` : gt`Capture screenshot`}
                type="button"
                className="relative"
                disabled={captureDisabled}
              />
            }
            label={recording ? gt`Stop recording` : gt`Screenshot · Shift-click to record`}
          >
            <Camera className={cn(recording && "text-destructive")} />
            {recording ? (
              <span className="absolute right-0.5 top-0.5 size-1.5 motion-safe:animate-status-pulse rounded-full bg-destructive" />
            ) : null}
          </SharedTooltipTrigger>
        ) : null}
        {viewport && onViewportChange ? (
          <PreviewViewportSizeToggle
            viewport={viewport}
            disabled={viewportDisabled}
            onChange={onViewportChange}
          />
        ) : null}
        {onPictureInPicture ? (
          <SharedTooltipTrigger
            render={
              <Button
                variant={pictureInPicture ? "secondary" : "ghost"}
                size="icon-xs"
                onPointerEnter={
                  pictureInPictureDisabled ? undefined : preloadThreadPreviewMiniPlayer
                }
                onFocus={pictureInPictureDisabled ? undefined : preloadThreadPreviewMiniPlayer}
                onClick={onPictureInPicture}
                aria-label={
                  pictureInPicture ? gt`Close floating preview` : gt`Float preview over chat`
                }
                aria-pressed={pictureInPicture ? "true" : "false"}
                type="button"
                disabled={pictureInPictureDisabled}
              />
            }
            label={pictureInPicture ? gt`Close floating preview` : gt`Float preview over chat`}
          >
            <PictureInPicture2 className={cn(pictureInPicture && "text-primary")} />
          </SharedTooltipTrigger>
        ) : null}
        {controlAction}
      </form>
      <div
        aria-hidden
        data-loading={loading}
        className="preview-loading-progress pointer-events-none absolute bottom-0 left-0 z-10 h-0.5 w-full origin-left rounded-r-full bg-primary"
        style={{ boxShadow: "0 0 6px 1px var(--color-ring)" }}
      />
    </div>
  );
}
