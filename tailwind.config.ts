import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#030806",
        panel: "#0A1512",
        surface: "#10231E",
        raised: "#162F29",
        line: "#295B4F",
        ink: "#EAE7E1",
        muted: "#8FA9A2",
        brand: "#A5C1E9",
        "brand-strong": "#5986C5",
        "brand-deep": "#30507D",
        plasma: "#569F8C",
        sand: "#C6B99F",
        success: "#65D49B",
        warning: "#DCCC7B",
        danger: "#F27A7A",
      },
      boxShadow: {
        depth: "0 24px 72px rgba(0, 0, 0, .48), inset 0 1px 0 rgba(220, 239, 234, .045)",
        inset: "inset 0 1px 0 rgba(220, 239, 234, .035), inset 0 -1px 0 rgba(0, 0, 0, .28)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["SFMono-Regular", "ui-monospace", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
