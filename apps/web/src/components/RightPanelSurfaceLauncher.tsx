import { msg, T, useGT, useMessages } from "gt-react";
import {
  Bot,
  ChevronDown,
  FileDiff,
  Files,
  Globe2,
  MessagesSquare,
  Smartphone,
  TerminalSquare,
} from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "~/components/ui/button";
import { Kbd } from "~/components/ui/kbd";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "~/components/ui/menu";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { isElementOfAnyWindow, useOwnerWindow } from "~/lib/ownerWindow";
import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";

import {
  preloadPullRequestDetailPanel,
  preloadThreadPullRequestsPanel,
} from "./chat/rightPanelSurfacePreload";
import {
  LAUNCHER_SHORTCUT_BLOCKING_LAYERS,
  surfaceShortcutActionForKey,
  surfaceShortcutTargetsTypingContext,
} from "./SeamRightPanelTabs";

const SURFACE_UNAVAILABLE_HINTS = {
  browser: msg("Only available in the desktop app."),
  terminal: msg("Available when a project is open."),
  files: msg("Available when a project is open."),
  diff: msg("Available for Git repositories."),
  pullRequest: msg("No pull request on this branch yet."),
  pullRequests: msg("No linked items available."),
  device: msg("Available from a thread."),
  subagents: msg("No subagents in this thread yet."),
  sideChat: msg("Available after the first message."),
} as const;

type SurfaceArtKind =
  | "browser"
  | "terminal"
  | "files"
  | "diff"
  | "device"
  | "sideChat"
  | "pullRequest"
  | "pullRequests"
  | "subagents";

const STICKER_BASE_CLASS =
  "overflow-visible drop-shadow-sm transition-transform duration-200 ease-out group-hover:drop-shadow-md group-data-[highlighted=true]:drop-shadow-md motion-reduce:transition-none";

const STICKER_BACKING_CLASS = "fill-surface-launcher-sticker stroke-surface-launcher-sticker";

function SurfaceTileArtwork({ kind }: { kind: SurfaceArtKind }) {
  const browserClipId = useId();
  switch (kind) {
    case "browser":
      return (
        <svg
          aria-hidden="true"
          width="60"
          height="52"
          viewBox="0 0 60 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:-rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:-rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="4"
            y="4"
            width="50"
            height="42"
            rx="11"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <clipPath id={browserClipId}>
            <rect x="5.5" y="5.5" width="47" height="39" rx="9.5" />
          </clipPath>
          <g clipPath={`url(#${browserClipId})`}>
            <rect x="5.5" y="5.5" width="47" height="39" className="fill-surface-browser-bg" />
            <rect x="5.5" y="5.5" width="47" height="11" className="fill-surface-browser-chrome" />
            <line
              x1="5.5"
              y1="16.5"
              x2="52.5"
              y2="16.5"
              className="stroke-surface-browser-border"
              strokeWidth="1"
            />
            <circle cx="12.5" cy="11.2" r="1.6" className="fill-error" />
            <circle cx="17.5" cy="11.2" r="1.6" className="fill-warning" />
            <circle cx="22.5" cy="11.2" r="1.6" className="fill-success" />
            <rect
              x="27"
              y="9"
              width="19"
              height="4.4"
              rx="2.2"
              className="fill-foreground/10 dark:fill-foreground/14"
            />
            <rect
              x="10.5"
              y="20.5"
              width="25"
              height="5"
              rx="2.2"
              className="fill-info/20 dark:fill-info/25"
            />
            <rect
              x="10.5"
              y="28.5"
              width="31"
              height="2.6"
              rx="1.3"
              className="fill-foreground/14 dark:fill-foreground/18"
            />
            <rect
              x="10.5"
              y="33.5"
              width="19"
              height="2.6"
              rx="1.3"
              className="fill-foreground/10 dark:fill-foreground/12"
            />
          </g>
          <rect
            x="5.5"
            y="5.5"
            width="47"
            height="39"
            rx="9.5"
            className="stroke-surface-browser-border"
            strokeWidth="1.2"
          />
          <g className="svg-transform-fill-box origin-center drop-shadow-sm motion-safe:group-hover:animate-surface-launcher-cursor-float motion-safe:group-data-[highlighted=true]:animate-surface-launcher-cursor-float">
            <path
              d="M38 27.5L43.5 43.8L46.7 38.6L51.3 45L53.9 43.1L49.3 36.8L54.5 34L38 27.5Z"
              className="fill-black stroke-white"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case "terminal":
      return (
        <svg
          aria-hidden="true"
          width="58"
          height="52"
          viewBox="0 0 58 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="4"
            y="3.5"
            width="50"
            height="45"
            rx="11"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <rect
            x="5.5"
            y="5"
            width="47"
            height="42"
            rx="9.5"
            className="fill-surface-terminal-bg stroke-surface-terminal-bg"
            strokeWidth="1.2"
          />
          <path
            d="M13 17L18 21L13 25"
            className="stroke-white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="21.5"
            y="23.2"
            width="7.5"
            height="2.2"
            rx="1.1"
            className="fill-white motion-safe:group-hover:animate-surface-launcher-caret motion-safe:group-data-[highlighted=true]:animate-surface-launcher-caret"
          />
          <rect
            x="13"
            y="31.5"
            width="27"
            height="2.6"
            rx="1.3"
            className="svg-transform-fill-box origin-left scale-x-40 fill-white opacity-45 transition-[transform,translate,scale,opacity] duration-200 ease-out motion-safe:group-hover:scale-x-100 motion-safe:group-hover:opacity-90 motion-safe:group-data-[highlighted=true]:scale-x-100 motion-safe:group-data-[highlighted=true]:opacity-90 motion-reduce:transition-none"
          />
        </svg>
      );

    case "files":
      return (
        <svg
          aria-hidden="true"
          width="58"
          height="50"
          viewBox="0 0 58 50"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <path
            d="M5 12C5 8.1 8.1 5 12 5H21.2C22.8 5 24.3 5.7 25.3 6.9L27.4 9.5H46C49.9 9.5 53 12.6 53 16.5V38C53 41.9 49.9 45 46 45H12C8.1 45 5 41.9 5 38V12Z"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3.2"
          />
          <path
            d="M6.5 12.5C6.5 9.2 9.2 6.5 12.5 6.5H20.8C22.1 6.5 23.4 7.1 24.2 8.1L26.5 11H45.5C48.8 11 51.5 13.7 51.5 17V37.5C51.5 40.8 48.8 43.5 45.5 43.5H12.5C9.2 43.5 6.5 40.8 6.5 37.5V12.5Z"
            className="fill-surface-folder-back"
          />
          <g className="svg-transform-fill-box origin-bottom transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-2 motion-safe:group-hover:-rotate-6 motion-safe:group-data-[highlighted=true]:-translate-y-2 motion-safe:group-data-[highlighted=true]:-rotate-6 motion-reduce:transition-none">
            <rect
              x="13"
              y="14"
              width="20"
              height="19"
              rx="3"
              className="fill-surface-paper-front stroke-surface-paper-border"
              strokeWidth="1"
            />
            <line
              x1="16.5"
              y1="19"
              x2="27.5"
              y2="19"
              className="stroke-surface-paper-line"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="16.5"
              y1="22.5"
              x2="23.5"
              y2="22.5"
              className="stroke-surface-paper-border"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
          <g className="svg-transform-fill-box origin-bottom transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:rotate-6 motion-safe:group-data-[highlighted=true]:-translate-y-1.5 motion-safe:group-data-[highlighted=true]:rotate-6 motion-reduce:transition-none">
            <rect
              x="24.5"
              y="15"
              width="20"
              height="18"
              rx="3"
              className="fill-surface-paper-back stroke-surface-paper-border"
              strokeWidth="1"
            />
            <line
              x1="28"
              y1="20"
              x2="39"
              y2="20"
              className="stroke-surface-folder-back"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
          <rect
            x="6.5"
            y="15"
            width="45"
            height="28.5"
            rx="6.5"
            className="svg-transform-fill-box origin-bottom fill-surface-folder-front transition-transform duration-200 ease-out motion-safe:group-hover:scale-y-90 motion-safe:group-hover:-skew-x-3 motion-safe:group-data-[highlighted=true]:scale-y-90 motion-safe:group-data-[highlighted=true]:-skew-x-3 motion-reduce:transition-none"
          />
        </svg>
      );

    case "diff":
      return (
        <svg
          aria-hidden="true"
          width="56"
          height="52"
          viewBox="0 0 56 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:-rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:-rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="4"
            y="3.5"
            width="48"
            height="45"
            rx="11"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <rect
            x="5.5"
            y="5"
            width="45"
            height="42"
            rx="9.5"
            className="fill-background stroke-border dark:stroke-foreground/15"
            strokeWidth="1.2"
          />
          <rect
            x="10.5"
            y="11"
            width="22"
            height="3.2"
            rx="1.6"
            className="fill-muted-foreground/35"
          />
          <g className="transition-[transform,translate,scale,opacity] duration-200 ease-out motion-safe:group-hover:-translate-x-0.5 motion-safe:group-hover:opacity-55 motion-safe:group-data-[highlighted=true]:-translate-x-0.5 motion-safe:group-data-[highlighted=true]:opacity-55 motion-reduce:transition-none">
            <rect
              x="10"
              y="18"
              width="36"
              height="7.5"
              rx="3.2"
              className="fill-diff-deletion/20"
            />
            <path
              d="M14 21.75H17.6"
              className="stroke-diff-deletion"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect
              x="20.5"
              y="20.3"
              width="17"
              height="2.9"
              rx="1.45"
              className="fill-diff-deletion/75"
            />
          </g>
          <g className="transition-[transform,translate,scale,opacity] duration-200 ease-out motion-safe:group-hover:translate-x-0.5 motion-safe:group-data-[highlighted=true]:translate-x-0.5 motion-reduce:transition-none">
            <rect
              x="10"
              y="28"
              width="36"
              height="7.5"
              rx="3.2"
              className="fill-diff-addition/20"
            />
            <path
              d="M14 31.75H17.6M15.8 29.95V33.55"
              className="stroke-diff-addition"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect
              x="20.5"
              y="30.3"
              width="21"
              height="2.9"
              rx="1.45"
              className="fill-diff-addition/85"
            />
          </g>
          <rect
            x="10.5"
            y="38.5"
            width="16"
            height="2.8"
            rx="1.4"
            className="fill-muted-foreground/25"
          />
        </svg>
      );

    case "device":
      return (
        <svg
          aria-hidden="true"
          width="42"
          height="52"
          viewBox="0 0 42 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:-rotate-3 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:-rotate-3 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="7"
            y="2.5"
            width="28"
            height="47"
            rx="8.5"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <rect
            x="8.5"
            y="4"
            width="25"
            height="44"
            rx="6.8"
            className="fill-background stroke-foreground/85 dark:fill-code dark:stroke-foreground/60"
            strokeWidth="1.4"
          />
          <rect x="17.5" y="6.8" width="7" height="1.7" rx="0.85" className="fill-foreground/75" />
          <rect
            x="16.5"
            y="13"
            width="14"
            height="6.8"
            rx="3.4"
            className="fill-surface-imessage-blue"
          />
          <rect
            x="11.5"
            y="22"
            width="13"
            height="6.5"
            rx="3.25"
            className="fill-muted-foreground/25"
          />
          <rect
            x="15.5"
            y="30.8"
            width="15"
            height="6.8"
            rx="3.4"
            className="svg-transform-fill-box origin-right translate-y-0.5 scale-90 fill-surface-imessage-green opacity-75 transition-[transform,translate,scale,opacity] duration-200 ease-out motion-safe:group-hover:translate-y-0 motion-safe:group-hover:scale-100 motion-safe:group-hover:opacity-100 motion-safe:group-data-[highlighted=true]:translate-y-0 motion-safe:group-data-[highlighted=true]:scale-100 motion-safe:group-data-[highlighted=true]:opacity-100 motion-reduce:transition-none"
          />
          <rect
            x="17"
            y="44.2"
            width="8"
            height="1.3"
            rx="0.65"
            className="fill-muted-foreground/45"
          />
        </svg>
      );

    case "sideChat":
      return (
        <svg
          aria-hidden="true"
          width="58"
          height="52"
          viewBox="0 0 58 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:-rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:-rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <path
            d="M7 22C7 12.6 14.6 5 24 5H34C43.4 5 51 12.6 51 22C51 31.4 43.4 39 34 39H23L13.5 46.5L15.4 38.2C10.3 35.6 7 29.3 7 22Z"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 22C8.5 13.4 15.4 6.5 24 6.5H34C42.6 6.5 49.5 13.4 49.5 22C49.5 30.6 42.6 37.5 34 37.5H22.5L14.8 43.6L16.4 36.8C11.7 34.4 8.5 28.7 8.5 22Z"
            className="fill-warning"
          />
          <circle
            cx="21.5"
            cy="22"
            r="2.6"
            className="fill-card motion-safe:group-hover:animate-surface-launcher-dot-hop-1 motion-safe:group-data-[highlighted=true]:animate-surface-launcher-dot-hop-1"
          />
          <circle
            cx="29"
            cy="22"
            r="2.6"
            className="fill-card motion-safe:group-hover:animate-surface-launcher-dot-hop-2 motion-safe:group-data-[highlighted=true]:animate-surface-launcher-dot-hop-2"
          />
          <circle
            cx="36.5"
            cy="22"
            r="2.6"
            className="fill-card motion-safe:group-hover:animate-surface-launcher-dot-hop-3 motion-safe:group-data-[highlighted=true]:animate-surface-launcher-dot-hop-3"
          />
        </svg>
      );

    case "pullRequest":
      return (
        <svg
          aria-hidden="true"
          width="56"
          height="52"
          viewBox="0 0 56 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="5"
            y="4"
            width="46"
            height="44"
            rx="11"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <rect
            x="6.5"
            y="5.5"
            width="43"
            height="41"
            rx="9.5"
            className="fill-guest-surface stroke-guest/35"
            strokeWidth="1.2"
          />
          <line
            x1="19.5"
            y1="17"
            x2="19.5"
            y2="35"
            className="stroke-guest"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M36.5 32V24.5C36.5 20.5 33.5 18 29.5 18H25"
            className="stroke-success"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle
            cx="19.5"
            cy="16.5"
            r="3.5"
            className="fill-card stroke-guest"
            strokeWidth="2.3"
          />
          <circle
            cx="19.5"
            cy="35.5"
            r="3.5"
            className="fill-card stroke-guest"
            strokeWidth="2.3"
          />
          <circle
            cx="36.5"
            cy="34"
            r="3.5"
            className="fill-success stroke-card transition-transform duration-300 ease-out motion-safe:group-hover:-translate-x-1 motion-safe:group-hover:-translate-y-1 motion-safe:group-data-[highlighted=true]:-translate-x-1 motion-safe:group-data-[highlighted=true]:-translate-y-1"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "pullRequests":
      return (
        <svg
          aria-hidden="true"
          width="58"
          height="50"
          viewBox="0 0 58 50"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="4.5"
            y="7.5"
            width="49"
            height="35"
            rx="11.5"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3"
          />
          <rect
            x="6"
            y="9"
            width="46"
            height="32"
            rx="10"
            className="fill-muted stroke-border dark:stroke-foreground/15"
            strokeWidth="1.2"
          />
          <g className="svg-transform-fill-box origin-center transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-rotate-6 motion-safe:group-data-[highlighted=true]:translate-x-0.5 motion-safe:group-data-[highlighted=true]:-rotate-6">
            <rect
              x="12.5"
              y="18.5"
              width="18.5"
              height="13"
              rx="6.5"
              className="stroke-muted-foreground"
              strokeWidth="2.5"
            />
          </g>
          <g className="svg-transform-fill-box origin-center transition-transform duration-200 ease-out motion-safe:group-hover:-translate-x-0.5 motion-safe:group-hover:rotate-6 motion-safe:group-data-[highlighted=true]:-translate-x-0.5 motion-safe:group-data-[highlighted=true]:rotate-6">
            <rect
              x="27"
              y="18.5"
              width="18.5"
              height="13"
              rx="6.5"
              className="stroke-info"
              strokeWidth="2.5"
            />
          </g>
        </svg>
      );

    case "subagents":
      return (
        <svg
          aria-hidden="true"
          width="58"
          height="52"
          viewBox="0 0 58 52"
          fill="none"
          className={cn(
            STICKER_BASE_CLASS,
            "motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-2 motion-safe:group-hover:scale-105 motion-safe:group-data-[highlighted=true]:-translate-y-0.5 motion-safe:group-data-[highlighted=true]:rotate-2 motion-safe:group-data-[highlighted=true]:scale-105",
          )}
        >
          <rect
            x="8"
            y="12"
            width="42"
            height="34"
            rx="12"
            className={STICKER_BACKING_CLASS}
            strokeWidth="3.2"
          />
          <line
            x1="29"
            y1="6.5"
            x2="29"
            y2="13"
            className="stroke-muted-foreground"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle
            cx="29"
            cy="6"
            r="2.8"
            className="svg-transform-fill-box origin-center fill-warning opacity-0 motion-safe:group-hover:animate-surface-launcher-antenna-ping motion-safe:group-data-[highlighted=true]:animate-surface-launcher-antenna-ping"
          />
          <circle
            cx="29"
            cy="6"
            r="2.6"
            className="fill-warning stroke-surface-launcher-sticker"
            strokeWidth="1.2"
          />
          <rect
            x="9.5"
            y="13.5"
            width="39"
            height="31"
            rx="10.5"
            className="fill-muted stroke-border dark:stroke-foreground/15"
            strokeWidth="1.2"
          />
          <rect
            x="15"
            y="20.5"
            width="28"
            height="16"
            rx="6"
            className="fill-foreground dark:fill-code"
          />
          <circle
            cx="23.5"
            cy="28.5"
            r="2.5"
            className="svg-transform-fill-box origin-center fill-info motion-safe:group-hover:animate-surface-launcher-blink motion-safe:group-data-[highlighted=true]:animate-surface-launcher-blink"
          />
          <circle
            cx="34.5"
            cy="28.5"
            r="2.5"
            className="svg-transform-fill-box origin-center fill-info motion-safe:group-hover:animate-surface-launcher-blink motion-safe:group-data-[highlighted=true]:animate-surface-launcher-blink"
          />
        </svg>
      );
  }
}

function DisabledReasonTooltip(props: { reason: string; trigger: ReactElement }) {
  return <SharedTooltipTrigger render={props.trigger} label={props.reason} disabled={false} />;
}

export interface RightPanelSurfaceLauncherProps {
  open: boolean;
  onAddBrowser: () => void;
  onAddBrowserInProfile: (profileId: string) => void;
  browserProfiles: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  onAddTerminal: () => void;
  onAddDiff: () => void;
  onAddFiles: () => void;
  onAddPullRequest: () => void;
  onAddPullRequests: () => void;
  onAddDevice: () => void;
  /** Absent where subagents are not offered. */
  onAddSubagents?: (() => void) | undefined;
  /** Absent where side chats are not offered. */
  onAddSideChat?: (() => void) | undefined;
  browserAvailable: boolean;
  terminalAvailable: boolean;
  diffAvailable: boolean;
  filesAvailable: boolean;
  pullRequestAvailable: boolean;
  pullRequestsAvailable: boolean;
  deviceAvailable: boolean;
  subagentsAvailable: boolean;
  sideChatAvailable: boolean;
  sideChatDisabledReason: string | null;
}

function useSurfaceLauncherActions(props: RightPanelSurfaceLauncherProps, onSelect?: () => void) {
  const messages = useMessages();
  const wrap = (fn: () => void) => () => {
    onSelect?.();
    fn();
  };

  // Core workspace surfaces first (consistent 3x2 positions); thread-contextual surfaces last.
  return [
    {
      art: "browser" as const,
      label: msg("Browser"),
      icon: Globe2,
      shortcut: "B",
      available: props.browserAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.browser),
      onClick: wrap(props.onAddBrowser),
    },
    {
      art: "terminal" as const,
      label: msg("Terminal"),
      icon: TerminalSquare,
      shortcut: "T",
      available: props.terminalAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.terminal),
      onClick: wrap(props.onAddTerminal),
    },
    {
      art: "files" as const,
      label: msg("Files"),
      icon: Files,
      shortcut: "F",
      available: props.filesAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.files),
      onClick: wrap(props.onAddFiles),
    },
    {
      art: "diff" as const,
      label: msg("Changes"),
      icon: FileDiff,
      shortcut: "C",
      available: props.diffAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.diff),
      onClick: wrap(props.onAddDiff),
    },
    {
      art: "device" as const,
      label: msg("Device"),
      description: msg("Watch an iOS Simulator or Android Emulator."),
      icon: Smartphone,
      shortcut: "D",
      available: props.deviceAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.device),
      onClick: wrap(props.onAddDevice),
    },
    ...(props.onAddSideChat
      ? [
          {
            art: "sideChat" as const,
            label: msg("Side chat"),
            description: msg("Ask a side question while this thread keeps working."),
            icon: MessagesSquare,
            shortcut: "S",
            available: props.sideChatAvailable && !props.sideChatDisabledReason,
            disabledReason:
              props.sideChatDisabledReason ?? messages(SURFACE_UNAVAILABLE_HINTS.sideChat),
            onClick: wrap(props.onAddSideChat),
          },
        ]
      : []),
    {
      art: "pullRequest" as const,
      label: msg("Pull request"),
      icon: PullRequestGlyph.pullRequest,
      shortcut: "P",
      available: props.pullRequestAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.pullRequest),
      onPreload: preloadPullRequestDetailPanel,
      onClick: wrap(props.onAddPullRequest),
    },
    {
      art: "pullRequests" as const,
      label: msg("Linked items"),
      icon: PullRequestGlyph.link,
      shortcut: "L",
      available: props.pullRequestsAvailable,
      disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.pullRequests),
      onPreload: preloadThreadPullRequestsPanel,
      onClick: wrap(props.onAddPullRequests),
    },
    ...(props.onAddSubagents
      ? [
          {
            art: "subagents" as const,
            label: msg("Subagents"),
            description: msg("Watch and open subagents running for this thread."),
            icon: Bot,
            shortcut: "A",
            available: props.subagentsAvailable,
            disabledReason: messages(SURFACE_UNAVAILABLE_HINTS.subagents),
            onClick: wrap(props.onAddSubagents),
          },
        ]
      : []),
  ] as const;
}

type SurfaceLauncherAction = ReturnType<typeof useSurfaceLauncherActions>[number];

function SurfaceLauncherGrid(props: {
  availableActions: readonly SurfaceLauncherAction[];
  unavailableActions: readonly SurfaceLauncherAction[];
  highlight: string | null;
  setHighlight: (shortcut: string | null) => void;
  setRow: (shortcut: string, row: HTMLElement | null) => void;
  rowIndex: (target: EventTarget | null) => number;
  browserProfiles: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  onAddBrowserInProfile: (profileId: string) => void;
  itemRole?: "menuitem";
}) {
  const gt = useGT();
  const messages = useMessages();
  const { availableActions, unavailableActions, highlight, setHighlight, setRow, rowIndex } = props;
  const view = useOwnerWindow();

  return (
    <>
      {availableActions.length > 0 ? (
        <div className="grid grid-cols-2 gap-1.5 @xs:grid-cols-3">
          {availableActions.map((action) => {
            const highlighted = highlight === action.shortcut;
            const tile = (
              <div
                key={action.label}
                data-highlighted={highlighted ? "true" : undefined}
                className="group relative"
                onMouseEnter={() => {
                  if (rowIndex(view.document.activeElement) === -1) setHighlight(action.shortcut);
                }}
                onMouseLeave={() => {
                  if (rowIndex(view.document.activeElement) === -1) setHighlight(null);
                }}
              >
                <button
                  ref={(row) => setRow(action.shortcut, row)}
                  type="button"
                  role={props.itemRole}
                  aria-keyshortcuts={action.shortcut}
                  onPointerEnter={"onPreload" in action ? action.onPreload : undefined}
                  onFocus={() => {
                    setHighlight(action.shortcut);
                    if ("onPreload" in action) action.onPreload();
                  }}
                  onClick={action.onClick}
                  className={cn(
                    "relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl p-3 text-center transition-[background-color,transform,scale] duration-150 ease-out active:scale-98",
                    "hover:bg-foreground/5 focus-visible:bg-foreground/5 focus-visible:outline-none dark:hover:bg-foreground/7 dark:focus-visible:bg-foreground/7",
                    highlighted &&
                      "bg-foreground/5 dark:bg-foreground/7 forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2",
                  )}
                >
                  <span className="flex h-14 w-16 items-center justify-center">
                    <SurfaceTileArtwork kind={action.art} />
                  </span>
                  <span className="max-w-full truncate font-medium text-foreground text-xs">
                    {messages(action.label)}
                  </span>
                  <span className="pointer-events-none absolute top-1.5 right-1.5 opacity-45 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 group-data-[highlighted=true]:opacity-100">
                    <Kbd>{action.shortcut}</Kbd>
                  </span>
                </button>
                {action.label === "Browser" && props.browserProfiles.length > 1 ? (
                  <div className="absolute top-1.5 left-1.5 opacity-55 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                    <Menu>
                      <MenuTrigger
                        render={
                          <Button
                            aria-label={gt`Open browser in a profile`}
                            size="icon-xs"
                            variant="ghost-muted"
                          />
                        }
                      >
                        <ChevronDown className="size-3.5" />
                      </MenuTrigger>
                      <MenuPopup align="start" side="bottom" sideOffset={6} className="max-w-56">
                        {props.browserProfiles.map((profile) => (
                          <MenuItem
                            key={profile.id}
                            onClick={() => props.onAddBrowserInProfile(profile.id)}
                          >
                            <span className="min-w-0 truncate" dir={textDirection(profile.name)}>
                              {profile.name}
                            </span>
                          </MenuItem>
                        ))}
                      </MenuPopup>
                    </Menu>
                  </div>
                ) : null}
              </div>
            );

            if ("description" in action && action.description) {
              return (
                <SharedTooltipTrigger
                  key={action.label}
                  render={tile}
                  label={messages(action.description)}
                  side="bottom"
                />
              );
            }
            return tile;
          })}
        </div>
      ) : null}

      {unavailableActions.length > 0 ? (
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-1.5",
            availableActions.length > 0 && "mt-3.5 border-t border-border/60 pt-3",
          )}
        >
          {unavailableActions.map((action) => {
            const Icon = action.icon;
            return (
              <DisabledReasonTooltip
                key={action.label}
                reason={action.disabledReason}
                trigger={
                  <div
                    ref={(row) => setRow(action.shortcut, row)}
                    role="button"
                    tabIndex={0}
                    aria-disabled="true"
                    className="inline-flex cursor-default items-center gap-1.5 rounded-full border border-border/60 bg-foreground/3 px-2.5 py-1 text-muted-foreground text-xs opacity-55 dark:bg-foreground/5"
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span className="truncate">{messages(action.label)}</span>
                    <Kbd>{action.shortcut}</Kbd>
                  </div>
                }
              />
            );
          })}
        </div>
      ) : null}
    </>
  );
}

function useLauncherKeyboard(actions: readonly SurfaceLauncherAction[]) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLElement>());
  const availableActions = actions.filter((action) => action.available);
  const unavailableActions = actions.filter((action) => !action.available);
  const rowIndex = (target: EventTarget | null) =>
    actions.findIndex((action) => rows.current.get(action.shortcut) === target);
  const setRow = (shortcut: string, row: HTMLElement | null) => {
    if (row) rows.current.set(shortcut, row);
    else rows.current.delete(shortcut);
  };

  const moveHighlight = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return false;
    if (availableActions.length === 0) return false;
    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    if (!(forward || event.key === "ArrowUp" || event.key === "ArrowLeft")) return false;
    const onLauncher = event.target === event.currentTarget;
    const current = onLauncher
      ? actions.findIndex((action) => action.shortcut === highlight)
      : rowIndex(event.target);
    // Leave the profile trigger and its portaled menu in charge of their own keys.
    if (current === -1 && !onLauncher) return true;
    event.preventDefault();
    const next = forward
      ? (actions.slice(current + 1).find((action) => action.available) ?? availableActions[0])
      : (actions.slice(0, Math.max(current, 0)).findLast((action) => action.available) ??
        availableActions.at(-1));
    if (next) rows.current.get(next.shortcut)?.focus();
    return true;
  };

  return {
    highlight,
    setHighlight,
    availableActions,
    unavailableActions,
    rowIndex,
    setRow,
    moveHighlight,
  };
}

export function RightPanelSurfaceLauncher(props: RightPanelSurfaceLauncherProps) {
  const gt = useGT();
  const actions = useSurfaceLauncherActions(props);
  const {
    highlight,
    setHighlight,
    availableActions,
    unavailableActions,
    rowIndex,
    setRow,
    moveHighlight,
  } = useLauncherKeyboard(actions);

  // The panel's own window: a thread pop-out's panel must not take the main window's keys.
  const view = useOwnerWindow();
  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!props.open) return;
    const action = surfaceShortcutActionForKey(availableActions, event);
    if (!action) return;
    if (view.document.querySelector(LAUNCHER_SHORTCUT_BLOCKING_LAYERS)) return;
    const target = event.composedPath()[0] ?? event.target;
    if (isElementOfAnyWindow(target) && surfaceShortcutTargetsTypingContext(target)) return;
    event.preventDefault();
    event.stopPropagation();
    action.onClick();
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- subscribes a capture-phase window keydown listener for surface shortcuts while the menu is mounted
  useEffect(() => {
    const handler = (event: KeyboardEvent) => handleShortcut(event);
    view.addEventListener("keydown", handler, true);
    return () => view.removeEventListener("keydown", handler, true);
  }, [view]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (moveHighlight(event)) return;
    if (event.key === "Enter") {
      if (event.target !== event.currentTarget) return;
      const action = availableActions.find((candidate) => candidate.shortcut === highlight);
      if (!action) return;
      event.preventDefault();
      action.onClick();
    }
  };

  return (
    <div
      data-workspace-focus-default
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onBlur={() => setHighlight(null)}
      role="group"
      aria-label={gt`Open a surface`}
      data-surface-launcher-keys={
        props.open ? availableActions.map((action) => action.shortcut).join("") : undefined
      }
      className={cn(
        "@container scrollbar-gutter-both flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5 outline-none",
        "pb-(--workspace-topbar-height)",
      )}
    >
      <div className="w-full max-w-sm py-6">
        <h3 className="mb-4 text-center font-medium text-foreground text-sm">
          <T>Open a surface</T>
        </h3>
        <SurfaceLauncherGrid
          availableActions={availableActions}
          unavailableActions={unavailableActions}
          highlight={highlight}
          setHighlight={setHighlight}
          setRow={setRow}
          rowIndex={rowIndex}
          browserProfiles={props.browserProfiles}
          onAddBrowserInProfile={props.onAddBrowserInProfile}
        />
      </div>
    </div>
  );
}

export function RightPanelSurfacePopoverContent(
  props: RightPanelSurfaceLauncherProps & { onClose: () => void },
) {
  const gt = useGT();
  const actions = useSurfaceLauncherActions(props, props.onClose);
  const {
    highlight,
    setHighlight,
    availableActions,
    unavailableActions,
    rowIndex,
    setRow,
    moveHighlight,
  } = useLauncherKeyboard(actions);

  const handleKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const shortcutAction = surfaceShortcutActionForKey(availableActions, event.nativeEvent);
    if (shortcutAction) {
      event.preventDefault();
      event.stopPropagation();
      shortcutAction.onClick();
      return;
    }
    if (moveHighlight(event)) return;
    if (event.key === "Enter" && event.target === event.currentTarget) {
      const action = availableActions.find((candidate) => candidate.shortcut === highlight);
      if (!action) return;
      event.preventDefault();
      action.onClick();
    }
  };

  return (
    <div
      role="menu"
      aria-label={gt`Add panel surface`}
      tabIndex={-1}
      onKeyDownCapture={handleKeyDownCapture}
      className="@container outline-none"
    >
      <SurfaceLauncherGrid
        availableActions={availableActions}
        unavailableActions={unavailableActions}
        highlight={highlight}
        setHighlight={setHighlight}
        setRow={setRow}
        rowIndex={rowIndex}
        browserProfiles={props.browserProfiles}
        onAddBrowserInProfile={(profileId) => {
          props.onClose();
          props.onAddBrowserInProfile(profileId);
        }}
        itemRole="menuitem"
      />
    </div>
  );
}
