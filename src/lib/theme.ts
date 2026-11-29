import type { CSSProperties } from "react";

export type SiteTheme = {
  background: string;
  text: string;
  accent: string;
  relief: number;
  shadowContrast: number;
};

export const defaultSiteTheme: SiteTheme = {
  background: "#eee9e4",
  text: "#34292c",
  accent: "#73505b",
  relief: 55,
  shadowContrast: 42,
};

export const themePresets: { name: string; theme: SiteTheme }[] = [
  { name: "Marfil y vino", theme: defaultSiteTheme },
  { name: "Papel y oliva", theme: { background: "#f8f7f4", text: "#3b432b", accent: "#60713f", relief: 45, shadowContrast: 38 } },
  { name: "Rosa empolvado", theme: { background: "#f2e7e9", text: "#48313d", accent: "#a05b74", relief: 48, shadowContrast: 36 } },
];

const hexPattern = /^#[0-9a-fA-F]{6}$/;

export function normalizeTheme(value?: Partial<SiteTheme>): SiteTheme {
  const color = (candidate: unknown, fallback: string) => typeof candidate === "string" && hexPattern.test(candidate) ? candidate.toLowerCase() : fallback;
  const amount = (candidate: unknown, fallback: number) => typeof candidate === "number" && Number.isFinite(candidate) ? Math.max(0, Math.min(100, Math.round(candidate))) : fallback;
  return {
    background: color(value?.background, defaultSiteTheme.background),
    text: color(value?.text, defaultSiteTheme.text),
    accent: color(value?.accent, defaultSiteTheme.accent),
    relief: amount(value?.relief, defaultSiteTheme.relief),
    shadowContrast: amount(value?.shadowContrast, defaultSiteTheme.shadowContrast),
  };
}

function rgb(hex: string) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
}

function mix(first: string, second: string, ratio: number) {
  const a = rgb(first);
  const b = rgb(second);
  return `#${a.map((channel, index) => Math.round(channel * (1 - ratio) + b[index] * ratio).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string) {
  const channels = rgb(hex).map(value => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastRatio(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function themeStyles(value?: Partial<SiteTheme>): CSSProperties {
  const theme = normalizeTheme(value);
  const depth = theme.relief / 100;
  const contrast = theme.shadowContrast / 100;
  const distance = Math.round(2 + depth * 13);
  const blur = Math.round(6 + depth * 25);
  const smallDistance = Math.max(2, Math.round(distance * 0.55));
  const smallBlur = Math.max(5, Math.round(blur * 0.6));
  const dark = mix(theme.background, "#000000", 0.06 + contrast * 0.19);
  const light = mix(theme.background, "#ffffff", 0.12 + contrast * 0.42);
  const lightSurface = mix(theme.background, luminance(theme.background) > 0.5 ? "#ffffff" : "#000000", 0.1);
  const mutedCandidate = mix(theme.text, theme.background, 0.25);
  const buttonText = contrastRatio(theme.accent, "#ffffff") >= contrastRatio(theme.accent, "#1d1b1a") ? "#ffffff" : "#1d1b1a";
  const accentHover = mix(theme.accent, theme.background, 0.13);
  return {
    "--surface": theme.background,
    "--surface-light": lightSurface,
    "--cream": theme.background,
    "--ink": theme.text,
    "--wine": theme.accent,
    "--line": mix(theme.background, theme.text, 0.2),
    "--muted": contrastRatio(mutedCandidate, theme.background) >= 4.5 ? mutedCandidate : theme.text,
    "--hero-panel": mix(theme.background, theme.accent, 0.08),
    "--story-panel": mix(theme.background, theme.accent, 0.055),
    "--footer-panel": mix(theme.background, theme.accent, 0.15),
    "--shadow-dark": dark,
    "--shadow-light": light,
    "--raised": `${distance}px ${distance}px ${blur}px ${dark}, -${distance}px -${distance}px ${blur}px ${light}`,
    "--raised-small": `${smallDistance}px ${smallDistance}px ${smallBlur}px ${dark}, -${smallDistance}px -${smallDistance}px ${smallBlur}px ${light}`,
    "--pressed": `inset ${smallDistance}px ${smallDistance}px ${smallBlur}px ${dark}, inset -${smallDistance}px -${smallDistance}px ${smallBlur}px ${light}`,
    "--button-text": buttonText,
    "--accent-hover": accentHover,
  } as CSSProperties;
}
