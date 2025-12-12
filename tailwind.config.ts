import type { Config } from "tailwindcss";

const createScale = (values: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, `hsl(${value})`])
  );

const neutralScale = createScale({
  "50": "216 33% 97%",
  "100": "214 31% 94%",
  "200": "213 27% 88%",
  "300": "214 24% 80%",
  "400": "218 20% 68%",
  "500": "222 18% 52%",
  "600": "223 21% 43%",
  "700": "224 24% 34%",
  "800": "225 30% 24%",
  "900": "224 36% 16%",
});

const primaryScale = createScale({
  "50": "216 60% 95%",
  "100": "217 55% 90%",
  "200": "218 52% 80%",
  "300": "219 50% 68%",
  "400": "220 48% 55%",
  "500": "220.5882 46.789% 42.7451%",
  "600": "220 48% 34%",
  "700": "221 50% 27%",
  "800": "222 52% 20%",
  "900": "223 54% 15%",
});

const secondaryScale = createScale({
  "50": "38 85% 96%",
  "100": "38 88% 91%",
  "200": "38 89% 84%",
  "300": "38 90% 76%",
  "400": "38 90% 72%",
  "500": "38.6364 89.1892% 70.9804%",
  "600": "34 80% 60%",
  "700": "32 70% 49%",
  "800": "30 65% 40%",
  "900": "28 60% 32%",
});

const accentScale = createScale({
  "50": "201 65% 95%",
  "100": "201 55% 90%",
  "200": "201 50% 80%",
  "300": "201 46% 72%",
  "400": "201 44% 66%",
  "500": "201.6867 40.0966% 59.4118%",
  "600": "200 42% 48%",
  "700": "199 44% 38%",
  "800": "198 46% 30%",
  "900": "197 48% 22%",
});

const destructiveScale = createScale({
  "50": "336 70% 96%",
  "100": "336 66% 91%",
  "200": "336 60% 82%",
  "300": "336 55% 70%",
  "400": "336 52% 58%",
  "500": "336 50% 47%",
  "600": "336 45% 38%",
  "700": "336 40% 31%",
  "800": "336 35% 24%",
  "900": "292.9412 22.0779% 15.098%",
});

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        gray: neutralScale,
        slate: neutralScale,
        zinc: neutralScale,
        neutral: neutralScale,
        stone: neutralScale,
        green: primaryScale,
        emerald: primaryScale,
        teal: accentScale,
        cyan: accentScale,
        sky: accentScale,
        blue: accentScale,
        red: destructiveScale,
        rose: destructiveScale,
        pink: destructiveScale,
        orange: secondaryScale,
        amber: secondaryScale,
        yellow: secondaryScale,
        purple: destructiveScale,
        violet: destructiveScale,
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
