/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F4F4F5",       // zinc-100 primary text
        paper: "#09090B",     // zinc-950 dark background
        surface: "#18181B",   // zinc-900 card surface
        border: "#27272A",    // zinc-800 border
        accent: "#6366F1",    // Indigo primary accent
        accentSoft: "rgba(99, 102, 241, 0.15)", // translucent soft indigo background
        advance: "#10B981",   // Emerald green
        review: "#F59E0B",    // Amber yellow
        rejected: "#EF4444",  // Rose red
        muted: "#A1A1AA",     // zinc-400 secondary text
      },
      fontFamily: {
        display: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
}
