/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1B2430",       // near-black slate, primary text
        paper: "#F7F8FA",     // page background, cool off-white
        surface: "#FFFFFF",
        border: "#E2E5EA",
        accent: "#2F6F5E",    // deep teal-green — deliberate, not the default terracotta
        accentSoft: "#E7F0EC",
        advance: "#2F6F5E",
        review: "#B8792B",
        rejected: "#9B3B3B",
        muted: "#6B7280",
      },
      fontFamily: {
        display: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
}
