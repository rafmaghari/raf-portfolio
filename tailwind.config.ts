import type { Config } from "tailwindcss";

const config: Config = require("./tailwind.config.js");

export default {
  ...config,
  theme: {
    extend: {
      ...config.theme?.extend,
      fontFamily: {
        sans: ["var(--font-dm)", "system-ui", "sans-serif"],
        display: ["var(--font-syne)", "system-ui", "sans-serif"],
      },
    },
  },
};
