/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        blackhole: {
          50: "#fef2f2",
          500: "#e11d48",
          600: "#be123c",
          700: "#9f1239",
        },
        supernova: {
          50: "#eff6ff",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
        ink: {
          900: "#0a0a0b",
          800: "#141418",
          700: "#1d1d23",
          600: "#2a2a33",
          500: "#3a3a47",
          400: "#5b5b6e",
          300: "#8a8aa0",
          200: "#b8b8c9",
          100: "#e4e4ec",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
