import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./config/**/*.{js,ts}"],
  theme: {
    extend: {
      colors: {
        berry: "#68384a",
        roseMilk: "#fff4f8",
      },
      boxShadow: {
        card: "0 10px 28px rgba(120, 64, 84, 0.10)",
        soft: "0 12px 30px rgba(255, 127, 161, 0.26)",
      },
    },
  },
  plugins: [],
};

export default config;
