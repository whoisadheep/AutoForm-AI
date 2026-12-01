import { Easing } from "remotion";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

const spaceGrotesk = loadSpaceGrotesk("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});
const inter = loadInter("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});
const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

export const theme = {
  colors: {
    bg: "#09090F",
    bgAlt: "#12121C",
    surface: "rgba(24, 24, 38, 0.85)",
    surfaceBorder: "rgba(255, 255, 255, 0.09)",
    primary: "#7C3AED", // Hero electric violet
    accent: "#22D3EE",  // Crisp cyan
    success: "#10B981", // Emerald for filled/submitted
    rose: "#FB7185",    // Warm rose for romantic hook & deadline alert
    text: "#F8FAFC",
    textDim: "#94A3B8",
    glow: "rgba(124, 58, 237, 0.42)",
    cyanGlow: "rgba(34, 211, 238, 0.35)",
    roseGlow: "rgba(251, 113, 133, 0.35)",
  },
  fonts: {
    display: spaceGrotesk.fontFamily,
    body: inter.fontFamily,
    mono: jetBrainsMono.fontFamily,
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 165, mass: 0.6 },
    smooth: { damping: 20, stiffness: 95, mass: 1 },
    bouncy: { damping: 11, stiffness: 175, mass: 0.7 },
  },
  // 9:16 Instagram Reels Safe Zone (1080x1920)
  safeZone: {
    top: 260,
    bottom: 430,
    left: 76,
    right: 112, // extra clearance on right for IG like/comment/share icons
  },
} as const;
