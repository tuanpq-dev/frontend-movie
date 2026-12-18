// Logo "Thúng Phim": cái thúng có nút play. Màu lấy theo token (text-primary / fill-white).
export const LogoMark = ({ className = "" }) => (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
        <path
            d="M9 12a7 7 0 0 1 14 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
        />
        <rect x="3" y="11" width="26" height="4" rx="2" fill="currentColor" />
        <path
            d="M5.5 16.5h21l-2.1 10.8a2 2 0 0 1-2 1.7H9.6a2 2 0 0 1-2-1.7Z"
            fill="currentColor"
        />
        <path d="M13.5 19v7l6-3.5Z" className="fill-white" />
    </svg>
);

// size: "md" (header) | "lg" (footer); tagline: hiện dòng phụ; textClassName: ẩn/hiện chữ theo màn hình
const Logo = ({ size = "md", tagline = true, textClassName = "" }) => {
    const isLarge = size === "lg";
    return (
        <span className="flex items-center gap-2">
            <LogoMark
                className={`shrink-0 text-primary ${
                    isLarge
                        ? "h-12 w-12"
                        : "h-9 w-9 min-[1025px]:h-10 min-[1025px]:w-10"
                }`}
            />
            <span className={textClassName}>
                <span
                    className={`block whitespace-nowrap font-black uppercase tracking-wide text-white ${
                        isLarge ? "text-3xl leading-8" : "text-lg leading-5"
                    }`}
                >
                    Thúng <span className="text-primary">Phim</span>
                </span>
                {tagline && (
                    <span className="block text-[10px] text-gray-400">
                        Phim hay đầy thúng
                    </span>
                )}
            </span>
        </span>
    );
};

export default Logo;
