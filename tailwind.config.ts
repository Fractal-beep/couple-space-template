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
        card: "0 18px 42px rgba(118, 72, 88, 0.12)",
        soft: "0 18px 38px rgba(238, 117, 153, 0.24)",
      },
    },
  },
  plugins: [],
};

export default config;
