/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: { deep: "#071424", abyss: "#0b1220", cyan: "#0ea5e9", teal: "#14b8a6" }
      },
      boxShadow: { glass: "0 10px 40px rgba(0,0,0,0.35)" }
    },
  },
  plugins: [],
};
