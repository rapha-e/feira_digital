/**
 * Paleta curada de temas visuais para personalização da Vitrine (A4)
 * Todas as classes Tailwind são literais completas para evitar purge no build.
 */

export type StoreThemeKey = "emerald" | "rose" | "amber" | "blue" | "purple" | "stone";

export interface StoreThemeConfig {
  key: StoreThemeKey;
  label: string;
  swatch: string;
  gradientFrom: string;
  gradientTo: string;
  accentHex: string;
  bannerBg: string;
  badgeBg: string;
  badgeText: string;
  ringColor: string;
  buttonBg: string;
}

export const STORE_THEMES: Record<StoreThemeKey, StoreThemeConfig> = {
  emerald: {
    key: "emerald",
    label: "Esmeralda",
    swatch: "bg-emerald-600",
    gradientFrom: "#064e3b",
    gradientTo: "#0c0a09",
    accentHex: "#10b981",
    bannerBg: "from-emerald-900 via-emerald-800 to-stone-900",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-800",
    ringColor: "ring-emerald-500/20",
    buttonBg: "bg-emerald-600 hover:bg-emerald-700",
  },
  rose: {
    key: "rose",
    label: "Rosa Boutique",
    swatch: "bg-rose-600",
    gradientFrom: "#881337",
    gradientTo: "#1c1917",
    accentHex: "#f43f5e",
    bannerBg: "from-rose-900 via-rose-800 to-stone-900",
    badgeBg: "bg-rose-50 border-rose-200",
    badgeText: "text-rose-800",
    ringColor: "ring-rose-500/20",
    buttonBg: "bg-rose-600 hover:bg-rose-700",
  },
  amber: {
    key: "amber",
    label: "Dourado Gourmet",
    swatch: "bg-amber-500",
    gradientFrom: "#78350f",
    gradientTo: "#1c1917",
    accentHex: "#f59e0b",
    bannerBg: "from-amber-900 via-amber-800 to-stone-900",
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-900",
    ringColor: "ring-amber-500/25",
    buttonBg: "bg-amber-600 hover:bg-amber-700",
  },
  blue: {
    key: "blue",
    label: "Azul Royal",
    swatch: "bg-blue-600",
    gradientFrom: "#1e3a8a",
    gradientTo: "#0f172a",
    accentHex: "#3b82f6",
    bannerBg: "from-blue-900 via-blue-800 to-slate-900",
    badgeBg: "bg-blue-50 border-blue-200",
    badgeText: "text-blue-800",
    ringColor: "ring-blue-500/20",
    buttonBg: "bg-blue-600 hover:bg-blue-700",
  },
  purple: {
    key: "purple",
    label: "Roxo Criativo",
    swatch: "bg-purple-600",
    gradientFrom: "#581c87",
    gradientTo: "#1c1917",
    accentHex: "#a855f7",
    bannerBg: "from-purple-900 via-purple-800 to-stone-900",
    badgeBg: "bg-purple-50 border-purple-200",
    badgeText: "text-purple-800",
    ringColor: "ring-purple-500/20",
    buttonBg: "bg-purple-600 hover:bg-purple-700",
  },
  stone: {
    key: "stone",
    label: "Preto Minimal",
    swatch: "bg-stone-900",
    gradientFrom: "#292524",
    gradientTo: "#0c0a09",
    accentHex: "#a8a29e",
    bannerBg: "from-stone-900 via-stone-800 to-black",
    badgeBg: "bg-stone-100 border-stone-300",
    badgeText: "text-stone-800",
    ringColor: "ring-stone-900/15",
    buttonBg: "bg-stone-900 hover:bg-stone-800",
  },
};

export const STORE_THEME_LIST: StoreThemeConfig[] = Object.values(STORE_THEMES);

export function getStoreTheme(colorKey?: string | null): StoreThemeConfig {
  if (colorKey && colorKey in STORE_THEMES) {
    return STORE_THEMES[colorKey as StoreThemeKey];
  }
  return STORE_THEMES.emerald;
}
