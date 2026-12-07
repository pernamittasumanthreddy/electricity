/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#101510",
        surface: "#192019",
        "surface-elevated": "#202920",
        lime: {
          electric: "#B7F56A",
          soft: "#D8FF9A",
          dim: "#82B842",
        },
        ink: {
          primary: "#F5F7F0",
          muted: "#A3AD9F",
          subtle: "#6D776A",
        },
        gridline: "#303B2F",
      },
      fontFamily: {
        display: ['"Segoe UI Variable Display"', '"Bahnschrift"', "system-ui", "sans-serif"],
        sans: ['"Segoe UI Variable Text"', '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ['"Cascadia Code"', '"Consolas"', "monospace"],
      },
      boxShadow: {
        glow: "0 0 32px -6px rgba(183, 245, 106, 0.32)",
        "glow-sm": "0 0 18px -4px rgba(183, 245, 106, 0.25)",
        card: "0 20px 50px -20px rgba(0, 0, 0, 0.65)",
      },
      backgroundImage: {
        "grid-pattern":
          "linear-gradient(to right, rgba(48, 59, 47, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(48, 59, 47, 0.35) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
