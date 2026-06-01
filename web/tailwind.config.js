/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // 🌸 Dusty Wedding palette — muted, editorial, nịnh mắt
        // Tone-down từ "chói" sang "ấm áp + dusty + sang"
        cream: {
          50: "#FBF6EF",
          100: "#F5EFE6", // main bg light - warmer off-white
          200: "#EDE4D5",
          300: "#E0D1BB",
          400: "#D0BC9C",
          500: "#BBA379",
        },
        blush: {
          50: "#FAF1F1",
          100: "#F2DFE1",
          200: "#E5BEC5", // soft powder pink
          300: "#D8A3AC",
          400: "#C9818E", // muted dusty rose
          500: "#B86A78", // primary accent — dusty
          600: "#9F5564",
          700: "#7F4250",
          800: "#5E3038",
          900: "#3F2026",
        },
        gold: {
          50: "#F7F1E6",
          100: "#EFE3CC",
          200: "#DEC79A",
          300: "#CBAB72",
          400: "#B89472", // warmer rose gold
          500: "#9D7A5C",
          600: "#7E5F46",
          700: "#5E4633",
          800: "#3F2E20",
          900: "#251A12",
        },
        sage: {
          50: "#F2F5EC",
          100: "#E2E9D2",
          200: "#C7D2AC",
          300: "#A8B886",
          400: "#8BA079", // muted sage
          500: "#6F8260",
          600: "#56664A",
          700: "#414F37",
          800: "#2E3826",
          900: "#1F2519",
        },
        // Warm dark plum — không pure black, ấm áp
        plum: {
          50: "#F7F3F4",
          100: "#EBE1E3",
          200: "#D5C2C6",
          300: "#AE96A0",
          400: "#856B77",
          500: "#5E4A55",
          600: "#48383F",
          700: "#382B31",
          800: "#2A2025",
          900: "#1F1418", // dark mode bg
          950: "#170E11", // deepest dark
        },
        // Aliases — accent = blush, ink = warm neutrals (DUSTIER, more readable)
        accent: {
          50: "#FAF1F1",
          100: "#F2DFE1",
          200: "#E5BEC5",
          300: "#D8A3AC",
          400: "#C9818E",
          500: "#B86A78",
          600: "#9F5564",
          700: "#7F4250",
          800: "#5E3038",
          900: "#3F2026",
        },
        ink: {
          50: "#F9F7F4",
          100: "#F0EBE5",
          200: "#DCD2C7",
          300: "#BBAB9B",
          400: "#8E7E70", // muted body text (used minimal)
          500: "#695B50", // body text light — readable now
          600: "#4F4339", // emphasized body
          700: "#382F28", // strong body
          800: "#241E1A",
          900: "#15110E", // headings — almost black warm
          950: "#0A0807",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["'Playfair Display'", "Georgia", "serif"],
        script: ["'Caveat'", "'Brush Script MT'", "cursive"],
      },
      fontSize: {
        "display-2xl": ["clamp(3rem, 6vw, 5rem)", { lineHeight: "1.05", letterSpacing: "-0.02em" }],
        "display-xl": ["clamp(2.5rem, 5vw, 4rem)", { lineHeight: "1.1", letterSpacing: "-0.015em" }],
        "display-lg": ["clamp(2rem, 4vw, 3rem)", { lineHeight: "1.15", letterSpacing: "-0.01em" }],
      },
      backgroundImage: {
        // Signature gradient — dusty blush, không neon
        "gradient-blush": "linear-gradient(135deg, #D8A3AC 0%, #C9818E 50%, #B86A78 100%)",
        "gradient-gold": "linear-gradient(135deg, #CBAB72 0%, #B89472 100%)",
        "gradient-cream": "linear-gradient(180deg, #F5EFE6 0%, #EDE4D5 100%)",
        "gradient-romance": "linear-gradient(135deg, #F2DFE1 0%, #EFE3CC 50%, #E2E9D2 100%)",
        "gradient-romance-dark": "linear-gradient(135deg, #2A2025 0%, #1F1418 100%)",
        "watercolor-blush": "radial-gradient(circle, rgba(201, 129, 142, 0.22) 0%, transparent 70%)",
        "watercolor-sage": "radial-gradient(circle, rgba(139, 160, 121, 0.22) 0%, transparent 70%)",
      },
      boxShadow: {
        "soft": "0 4px 20px -5px rgba(184, 106, 120, 0.12), 0 2px 6px -2px rgba(0, 0, 0, 0.05)",
        "soft-lg": "0 20px 50px -15px rgba(184, 106, 120, 0.18), 0 10px 20px -5px rgba(0, 0, 0, 0.07)",
        "blush": "0 0 40px -10px rgba(201, 129, 142, 0.4)",
        "gold": "0 0 40px -10px rgba(184, 148, 114, 0.35)",
        "polaroid": "0 2px 4px rgba(0,0,0,0.07), 0 8px 16px rgba(0,0,0,0.1)",
      },
      animation: {
        "fade-in": "fade-in 0.5s ease-out",
        "fade-in-up": "fade-in-up 0.6s ease-out",
        "float": "float 6s ease-in-out infinite",
        "sway": "sway 5s ease-in-out infinite",
        "marquee": "marquee 30s linear infinite",
        "sparkle": "sparkle 2s ease-in-out infinite",
      },
      keyframes: {
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "float": {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(2deg)" },
        },
        "sway": {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        "marquee": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "sparkle": {
          "0%, 100%": { opacity: "0.3", transform: "scale(0.8)" },
          "50%": { opacity: "1", transform: "scale(1.2)" },
        },
      },
    },
  },
  plugins: [],
};
