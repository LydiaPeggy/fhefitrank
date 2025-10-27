import type { Config } from "tailwindcss";
import { designTokens } from "./design-tokens";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: designTokens.colors.light.primary,
        'primary-hover': designTokens.colors.light.primaryHover,
        secondary: designTokens.colors.light.secondary,
        'secondary-hover': designTokens.colors.light.secondaryHover,
        accent: designTokens.colors.light.accent,
        'accent-hover': designTokens.colors.light.accentHover,
      },
      fontFamily: {
        sans: designTokens.typography.fontFamily.sans,
        mono: designTokens.typography.fontFamily.mono,
      },
      fontSize: designTokens.typography.sizes,
      borderRadius: designTokens.borderRadius,
      boxShadow: {
        ...designTokens.shadows,
      },
      transitionDuration: {
        DEFAULT: designTokens.transitions.duration.normal,
      },
      backdropBlur: {
        glass: designTokens.glassmorphism.blur,
      },
    },
  },
  plugins: [],
};

export default config;


