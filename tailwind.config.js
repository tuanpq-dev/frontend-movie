/** @type {import('tailwindcss').Config} */
import defaultTheme from "tailwindcss/defaultTheme";

export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            // Bảng màu kiểu Netflix (nền gần đen, nhấn đỏ)
            colors: {
                surface: {
                    DEFAULT: "#141414", // nền trang
                    top: "#181818", // nền drawer, panel nổi
                    2: "#1F1F1F", // card, dropdown, panel
                    3: "#2A2A2A", // hover, skeleton
                    4: "#333333",
                    5: "#4D4D4D",
                    footer: "#0B0B0B",
                },
                primary: {
                    DEFAULT: "#E50914",
                    hover: "#F6121D",
                    ink: "#FFFFFF", // chữ trên nền primary (đỏ)
                },
                accent: "#1667CF", // badge lồng tiếng/tập
                muted: "#B3B3B3",
                line: "rgb(255 255 255 / 0.06)",
            },
            fontFamily: {
                sans: ["Inter", ...defaultTheme.fontFamily.sans],
            },
            height: {
                custom: "calc(100vh - 88px)",
            },
            width: {
                "content-inner": "min(400px, 100%)",
            },
            gridTemplateColumns: {
                footer: "2fr 1fr 1fr 1fr",
            },
        },
    },
    plugins: [],
};
