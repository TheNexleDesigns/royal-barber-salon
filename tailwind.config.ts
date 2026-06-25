import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          black: "#000000",
          charcoal: "#0A0A0A",
          surface: "#121212",
          teal: "#20B2AA",
          tealLight: "#3FD4CB",
          tealDark: "#178F88",
          gold: "#C9A227",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      backgroundImage: {
        "glass-gradient":
          "linear-gradient(135deg, rgba(32,178,170,0.08) 0%, rgba(0,0,0,0.4) 100%)",
      },
      boxShadow: {
        teal: "0 0 30px rgba(32,178,170,0.25)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
