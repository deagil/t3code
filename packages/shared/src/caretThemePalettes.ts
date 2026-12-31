import type { ThemeAppearance, ThemeColors, ThemeDefinition } from "./themePalettes.ts";

/** Caret brand colours. Keep in sync with `caret-theme.css`. */
const CARET_INK = "#171717";
const CARET_CARROT = "#ef7d22";

const WHITE = "#ffffff";
const NEAR_WHITE = "#fafafa";
const CANVAS_LIGHT = "#fcfcfc";
/** One step off the canvas so sidebar, canvas, and raised white read as three surfaces. */
const SIDEBAR_LIGHT = "#f0f0f1";
const SIDEBAR_CONTROL_LIGHT = "#e8e8ea";
const ZINC_100 = "#f4f4f5";
const ZINC_200 = "#e4e4e7";
const ZINC_300 = "#d4d4d8";
const ZINC_500 = "#71717a";
const ZINC_800 = "#27272a";
const NEAR_BLACK = "#0a0a0a";
const DARK_SURFACE = "#111111";
const DARK_RAISED = "#141414";
const DARK_BORDER = "#191919";
const DARK_INPUT = "#1e1e1e";
const DARK_TEXT = "#f5f5f5";
const DARK_MUTED = "#a1a1aa";

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mixHex(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex(
    a.r + (b.r - a.r) * amount,
    a.g + (b.g - a.g) * amount,
    a.b + (b.b - a.b) * amount,
  );
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function readableOn(background: string): string {
  return contrastRatio(background, WHITE) >= contrastRatio(background, CARET_INK)
    ? WHITE
    : CARET_INK;
}

function darken(hex: string, amount: number): string {
  return mixHex(hex, "#000000", amount);
}

function lighten(hex: string, amount: number): string {
  return mixHex(hex, WHITE, amount);
}

/** Neutral white / near-black default, in the spirit of stock T3 Code. */
export const CARET_LIGHT_THEME_COLORS: ThemeColors = {
  searchMatchBackground: "#fde68a",
  searchMatchForeground: CARET_INK,
  searchMatchActiveBackground: "#f5c518",
  searchMatchActiveForeground: CARET_INK,
  canvas: CANVAS_LIGHT,
  chrome: CANVAS_LIGHT,
  toolbar: CANVAS_LIGHT,
  toolbarForeground: ZINC_800,
  toolbarBorder: ZINC_200,
  toolbarControl: WHITE,
  toolbarControlForeground: ZINC_800,
  toolbarControlHover: ZINC_100,
  surface: WHITE,
  surfaceRaised: CANVAS_LIGHT,
  surfaceOverlay: WHITE,
  text: ZINC_800,
  textMuted: ZINC_500,
  border: ZINC_200,
  input: ZINC_300,
  focus: CARET_INK,
  accent: CARET_INK,
  accentForeground: WHITE,
  secondary: NEAR_WHITE,
  secondaryForeground: ZINC_800,
  muted: NEAR_WHITE,
  mutedForeground: ZINC_500,
  placeholder: ZINC_500,
  secondaryLabel: ZINC_500,
  iconMuted: ZINC_500,
  error: "#dc2626",
  errorForeground: "#b91c1c",
  errorSurface: "#fef2f2",
  warning: "#d97706",
  warningForeground: "#b45309",
  warningSurface: "#fffbeb",
  update: CARET_INK,
  updateForeground: CARET_INK,
  updateSurface: ZINC_100,
  accentSurface: ZINC_100,
  accentSurfaceForeground: ZINC_800,
  messageSurface: ZINC_100,
  messageForeground: ZINC_800,
  messageAction: CARET_INK,
  messageActionForeground: WHITE,
  messageActionHover: "#2a2a2a",
  codeBackground: WHITE,
  codeForeground: ZINC_800,
  sidebar: SIDEBAR_LIGHT,
  sidebarForeground: ZINC_800,
  sidebarMutedForeground: ZINC_500,
  sidebarControlSurface: SIDEBAR_CONTROL_LIGHT,
  sidebarRowHover: CANVAS_LIGHT,
  sidebarRowActive: WHITE,
  sidebarRowSelected: WHITE,
  sidebarBorder: ZINC_200,
  terminalBackground: CANVAS_LIGHT,
  terminalForeground: ZINC_800,
  terminalCursor: CARET_INK,
  terminalSelection: ZINC_200,
  terminalScrollbar: ZINC_300,
  terminalScrollbarHover: "#a1a1aa",
};

export const CARET_DARK_THEME_COLORS: ThemeColors = {
  searchMatchBackground: "#854d0e",
  searchMatchForeground: DARK_TEXT,
  searchMatchActiveBackground: "#f5c518",
  searchMatchActiveForeground: CARET_INK,
  canvas: NEAR_BLACK,
  chrome: NEAR_BLACK,
  toolbar: NEAR_BLACK,
  toolbarForeground: DARK_TEXT,
  toolbarBorder: DARK_BORDER,
  toolbarControl: DARK_SURFACE,
  toolbarControlForeground: DARK_TEXT,
  toolbarControlHover: DARK_RAISED,
  surface: DARK_SURFACE,
  surfaceRaised: DARK_SURFACE,
  surfaceOverlay: DARK_SURFACE,
  text: DARK_TEXT,
  textMuted: DARK_MUTED,
  border: DARK_BORDER,
  input: DARK_INPUT,
  focus: DARK_TEXT,
  accent: DARK_TEXT,
  accentForeground: NEAR_BLACK,
  secondary: DARK_SURFACE,
  secondaryForeground: DARK_TEXT,
  muted: DARK_SURFACE,
  mutedForeground: DARK_MUTED,
  placeholder: DARK_MUTED,
  secondaryLabel: DARK_MUTED,
  iconMuted: DARK_MUTED,
  error: "#f87171",
  errorForeground: "#fca5a5",
  errorSurface: "#3f1d1d",
  warning: "#fbbf24",
  warningForeground: "#fcd34d",
  warningSurface: "#3a2a0a",
  update: DARK_TEXT,
  updateForeground: DARK_TEXT,
  updateSurface: DARK_RAISED,
  accentSurface: DARK_RAISED,
  accentSurfaceForeground: DARK_TEXT,
  messageSurface: DARK_RAISED,
  messageForeground: DARK_TEXT,
  messageAction: DARK_TEXT,
  messageActionForeground: NEAR_BLACK,
  messageActionHover: WHITE,
  codeBackground: DARK_SURFACE,
  codeForeground: DARK_TEXT,
  sidebar: "#000000",
  sidebarForeground: DARK_TEXT,
  sidebarMutedForeground: DARK_MUTED,
  sidebarControlSurface: NEAR_BLACK,
  sidebarRowHover: "#131313",
  sidebarRowActive: "#1a1a1a",
  sidebarRowSelected: DARK_SURFACE,
  sidebarBorder: DARK_RAISED,
  terminalBackground: NEAR_BLACK,
  terminalForeground: DARK_TEXT,
  terminalCursor: DARK_TEXT,
  terminalSelection: "#3f3f46",
  terminalScrollbar: "#27272a",
  terminalScrollbarHover: "#3f3f46",
};

export function getCaretThemeColors(appearance: ThemeAppearance): ThemeColors {
  return appearance === "dark" ? CARET_DARK_THEME_COLORS : CARET_LIGHT_THEME_COLORS;
}

export const CARET_SWATCH_THEME_IDS = [
  "caret-yellow",
  "caret-red",
  "caret-orange",
  "caret-green",
  "caret-blue",
  "caret-purple",
  "caret-graphite",
] as const;

export type CaretSwatchThemeId = (typeof CARET_SWATCH_THEME_IDS)[number];

type SwatchSpec = {
  id: CaretSwatchThemeId;
  label: string;
  accent: string;
};

const SWATCHES: ReadonlyArray<SwatchSpec> = [
  { id: "caret-yellow", label: "Yellow", accent: "#f5c400" },
  { id: "caret-red", label: "Red", accent: "#e10600" },
  { id: "caret-orange", label: "Orange", accent: CARET_CARROT },
  { id: "caret-green", label: "Green", accent: "#00a651" },
  { id: "caret-blue", label: "Blue", accent: "#0066ff" },
  { id: "caret-purple", label: "Purple", accent: "#7c3aed" },
  { id: "caret-graphite", label: "Graphite", accent: "#3f3f46" },
];

function tintedLight(accent: string): ThemeColors {
  const canvas = mixHex(WHITE, accent, 0.045);
  const chrome = mixHex(WHITE, accent, 0.055);
  const sidebar = darken(mixHex(WHITE, accent, 0.085), 0.035);
  const muted = mixHex(WHITE, accent, 0.08);
  const border = mixHex("#e4e4e7", accent, 0.22);
  const action = relativeLuminance(accent) > 0.55 ? darken(accent, 0.08) : accent;
  const onAction = readableOn(action);
  return {
    ...CARET_LIGHT_THEME_COLORS,
    canvas,
    chrome,
    toolbar: chrome,
    toolbarBorder: border,
    toolbarControl: WHITE,
    toolbarControlHover: muted,
    surface: WHITE,
    surfaceRaised: canvas,
    surfaceOverlay: WHITE,
    border,
    input: mixHex(ZINC_300, accent, 0.18),
    focus: action,
    accent: action,
    accentForeground: onAction,
    secondary: muted,
    muted,
    update: action,
    updateForeground: action,
    updateSurface: muted,
    accentSurface: muted,
    messageSurface: mixHex(WHITE, accent, 0.09),
    messageAction: action,
    messageActionForeground: onAction,
    messageActionHover: darken(action, 0.08),
    sidebar,
    sidebarControlSurface: darken(sidebar, 0.03),
    sidebarRowHover: canvas,
    sidebarRowActive: WHITE,
    sidebarRowSelected: WHITE,
    sidebarBorder: border,
    terminalBackground: canvas,
    terminalCursor: action,
    terminalSelection: mixHex(WHITE, accent, 0.18),
    searchMatchActiveBackground: accent,
    searchMatchActiveForeground: readableOn(accent),
  };
}

function tintedDark(accent: string): ThemeColors {
  const canvas = mixHex(NEAR_BLACK, accent, 0.1);
  const chrome = mixHex(NEAR_BLACK, accent, 0.12);
  const surface = mixHex(DARK_SURFACE, accent, 0.12);
  const raised = mixHex(DARK_RAISED, accent, 0.14);
  const border = mixHex(DARK_BORDER, accent, 0.28);
  const action = relativeLuminance(accent) < 0.18 ? lighten(accent, 0.35) : lighten(accent, 0.08);
  const onAction = readableOn(action);
  return {
    ...CARET_DARK_THEME_COLORS,
    canvas,
    chrome,
    toolbar: chrome,
    toolbarBorder: border,
    toolbarControl: surface,
    toolbarControlHover: raised,
    surface,
    surfaceRaised: surface,
    surfaceOverlay: raised,
    border,
    input: mixHex(DARK_INPUT, accent, 0.18),
    focus: action,
    accent: action,
    accentForeground: onAction,
    secondary: surface,
    muted: surface,
    update: action,
    updateForeground: action,
    updateSurface: raised,
    accentSurface: raised,
    messageSurface: raised,
    messageAction: action,
    messageActionForeground: onAction,
    messageActionHover: lighten(action, 0.08),
    sidebar: mixHex("#000000", accent, 0.12),
    sidebarControlSurface: surface,
    sidebarRowHover: raised,
    sidebarRowActive: mixHex(DARK_SURFACE, accent, 0.2),
    sidebarRowSelected: surface,
    sidebarBorder: border,
    terminalBackground: canvas,
    terminalCursor: action,
    terminalSelection: mixHex(NEAR_BLACK, accent, 0.35),
    searchMatchActiveBackground: action,
    searchMatchActiveForeground: onAction,
  };
}

function swatchTheme(spec: SwatchSpec): ThemeDefinition {
  return {
    id: spec.id,
    label: spec.label,
    appearance: "light",
    colors: tintedLight(spec.accent),
    variants: { dark: tintedDark(spec.accent) },
  };
}

export const CARET_SWATCH_THEMES: ReadonlyArray<ThemeDefinition> = SWATCHES.map(swatchTheme);

export const CARET_SWATCH_ACCENTS: ReadonlyArray<{
  id: CaretSwatchThemeId | "mono";
  label: string;
  accent: string;
}> = [
  { id: "mono", label: "Mono", accent: CARET_INK },
  ...SWATCHES.map((swatch) => ({ id: swatch.id, label: swatch.label, accent: swatch.accent })),
];
