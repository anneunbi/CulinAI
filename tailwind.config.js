/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./pages/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        leaf: "#0F4D22",
        sprout: "#2C9A3C",
        lime: "#C6EE7C",
        mint: "#DDEBD3",
        line: "#E3EFDA",
        ice: "#E3F3F8",
        shelf: "#A9CFDD",
        drawer: "#CBE6EF",
        tomato: "#E5432D",
      },
      fontFamily: {
        sans: ["'Gabarito Variable'", "'Trebuchet MS'", "sans-serif"],
      },
      animation: { slide: "slide 1.6s ease-in-out infinite" },
      keyframes: { slide: { "0%": { left: "-40%" }, "100%": { left: "100%" } } },
    },
  },
  plugins: [],
};
