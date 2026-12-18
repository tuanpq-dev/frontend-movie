import { memo } from "react";
import { Link } from "react-router-dom";
import PosterImage from "@components/PosterImage";

// Khớp với lưới MovieGrid (2/3/4/5/6 cột)
const CARD_SIZES =
    "(min-width: 1280px) 16vw, (min-width: 1025px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw";

// Khớp với độ rộng card trong hàng ngang (MediaList variant="row")
const ROW_SIZES =
    "(min-width: 1280px) 17vw, (min-width: 1025px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 45vw";

// Card ngang 16:9 dùng thumbUrl: tên phim nằm trên ảnh, hover thì phóng to và hiện thêm thông tin.
const LandscapeCard = ({ movie }) => {
    const meta = [movie.year, movie.lang, movie.episodeCurrent]
        .filter(Boolean)
        .join(" • ");

    return (
        <Link
            to={`/phim/${movie.slug}`}
            className="group/card relative block overflow-hidden rounded-md bg-surface-3 transition-transform duration-300 ease-out hover:z-[1] hover:scale-110 hover:shadow-2xl hover:shadow-black/60"
        >
            <div className="relative aspect-video">
                <PosterImage
                    src={movie.thumbUrl || movie.posterUrl}
                    alt={movie.name || "thumbnail"}
                    widths={[320, 480, 640]}
                    sizes={ROW_SIZES}
                    className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface/95 via-surface/10 to-transparent" />
                {movie.quality && (
                    <span className="absolute left-1.5 top-1.5 rounded-sm bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-ink">
                        {movie.quality}
                    </span>
                )}
                <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-surface opacity-0 transition-opacity duration-300 group-hover/card:opacity-100">
                    <span className="ml-0.5 h-0 w-0 border-y-[6px] border-l-[10px] border-y-transparent border-l-surface" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5">
                    <h3 className="line-clamp-1 text-xs font-semibold text-white sm:text-sm">
                        {movie.name}
                    </h3>
                    {meta && (
                        <p className="line-clamp-1 max-h-0 text-[11px] text-gray-300 opacity-0 transition-all duration-300 group-hover/card:mt-0.5 group-hover/card:max-h-5 group-hover/card:opacity-100">
                            {meta}
                        </p>
                    )}
                </div>
            </div>
        </Link>
    );
};

// movie: object đã qua normalizeKKMovie (libs/kkphim.js)
// variant: "poster" (mặc định, poster dọc 2:3) | "landscape" (ảnh ngang 16:9, dùng trong hàng ngang)
const MovieCard = ({ movie, variant = "poster" }) => {
    if (variant === "landscape") return <LandscapeCard movie={movie} />;

    const badges = [movie.lang, movie.episodeCurrent].filter(Boolean);

    return (
        <Link to={`/phim/${movie.slug}`} className="group block min-w-0">
            <div className="relative overflow-hidden rounded-lg bg-surface-3 pb-[150%]">
                <PosterImage
                    src={movie.posterUrl}
                    alt={movie.name || "poster"}
                    sizes={CARD_SIZES}
                    className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-80"
                />
                {movie.quality && (
                    <span className="absolute left-2 top-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-ink">
                        {movie.quality}
                    </span>
                )}
                {badges.length > 0 && (
                    <div className="absolute bottom-0 left-1/2 flex max-w-[95%] -translate-x-1/2 overflow-hidden rounded-t-md text-[11px] text-white shadow">
                        {badges.map((badge, index) => (
                            <span
                                key={badge}
                                className={`truncate px-2 py-0.5 ${
                                    index === 0 ? "bg-surface-5" : "bg-accent"
                                }`}
                            >
                                {badge}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <h3 className="mt-2 line-clamp-1 text-sm font-medium text-white transition-colors group-hover:text-primary sm:text-[15px]">
                {movie.name}
            </h3>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted sm:text-[13px]">
                {movie.originName}
            </p>
        </Link>
    );
};

export default memo(MovieCard);
