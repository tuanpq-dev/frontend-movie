import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faChevronLeft,
    faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import MovieCard from "./MovieCard";

export const MovieGrid = ({ movies = [] }) => (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 md:gap-x-4 min-[1025px]:grid-cols-5 xl:grid-cols-6">
        {movies.map((movie) => (
            <MovieCard key={movie._id || movie.slug} movie={movie} />
        ))}
    </div>
);

// Độ rộng một card trong hàng ngang (dùng chung với skeleton)
export const ROW_ITEM_CLASS =
    "w-[44%] shrink-0 snap-start sm:w-[31%] md:w-[23.5%] min-[1025px]:w-[19%] xl:w-[15.8%]";
// Lề hai bên của hàng ngang; desktop chừa chỗ cho nút ‹ ›
export const ROW_GUTTER_CLASS = "px-3 sm:px-5 min-[1025px]:px-12";

const arrowClass =
    "absolute inset-y-0 z-[2] hidden w-12 items-center justify-center from-surface/90 to-transparent text-xl text-white opacity-0 transition-opacity hover:text-2xl group-hover/row:opacity-100 min-[1025px]:flex";

// Hàng card ngang cuộn được; desktop có nút ‹ › hiện khi hover.
const MovieRow = ({ movies }) => {
    const scrollerRef = useRef(null);
    const [edges, setEdges] = useState({ start: true, end: false });

    const updateEdges = useCallback(() => {
        const el = scrollerRef.current;
        if (!el) return;
        const start = el.scrollLeft <= 4;
        const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
        setEdges((prev) =>
            prev.start === start && prev.end === end ? prev : { start, end },
        );
    }, []);

    useEffect(() => {
        updateEdges();
    }, [movies, updateEdges]);

    const scrollPage = (direction) => {
        const el = scrollerRef.current;
        el?.scrollBy({
            left: direction * el.clientWidth * 0.85,
            behavior: "smooth",
        });
    };

    return (
        <div className="group/row relative">
            {/* py-6 -my-6: chừa chỗ cho card phóng to khi hover, tránh bị cắt */}
            <div
                ref={scrollerRef}
                onScroll={updateEdges}
                className={`scroll-row -my-6 flex snap-x snap-mandatory scroll-px-3 gap-2 overflow-x-auto py-6 sm:scroll-px-5 md:gap-3 min-[1025px]:scroll-px-12 ${ROW_GUTTER_CLASS}`}
            >
                {movies.map((movie) => (
                    <div
                        key={movie._id || movie.slug}
                        className={ROW_ITEM_CLASS}
                    >
                        <MovieCard movie={movie} variant="landscape" />
                    </div>
                ))}
            </div>
            {!edges.start && (
                <button
                    type="button"
                    onClick={() => scrollPage(-1)}
                    className={`${arrowClass} left-0 bg-gradient-to-r`}
                    aria-label="Cuộn sang trái"
                >
                    <FontAwesomeIcon icon={faChevronLeft} />
                </button>
            )}
            {!edges.end && (
                <button
                    type="button"
                    onClick={() => scrollPage(1)}
                    className={`${arrowClass} right-0 bg-gradient-to-l`}
                    aria-label="Cuộn sang phải"
                >
                    <FontAwesomeIcon icon={faChevronRight} />
                </button>
            )}
        </div>
    );
};

// movies: danh sách đã normalize; viewAllTo: link "Xem tất cả" (tùy chọn)
// variant: "grid" (mặc định, lưới poster) | "row" (hàng ngang card 16:9, dùng ở trang chủ)
const MediaList = ({ movies = [], title, viewAllTo, variant = "grid" }) => {
    if (!movies.length) return null;
    const isRow = variant === "row";

    return (
        <section
            className={
                isRow
                    ? "media-section bg-transparent py-3 text-white [contain-intrinsic-size:auto_300px] min-[1025px]:py-5"
                    : "media-section px-3 py-6 text-white sm:px-5 min-[1025px]:px-8 min-[1025px]:py-8"
            }
        >
            <div
                className={`group/title flex items-center gap-3 ${
                    isRow ? `mb-2 ${ROW_GUTTER_CLASS}` : "mb-4 sm:mb-5"
                }`}
            >
                <h2
                    className={
                        isRow
                            ? "text-base font-bold sm:text-lg min-[1025px]:text-xl"
                            : "text-lg font-bold sm:text-xl md:text-2xl min-[1025px]:text-[28px]"
                    }
                >
                    {title}
                </h2>
                {viewAllTo && (
                    <Link
                        to={viewAllTo}
                        className="ml-auto flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-white sm:ml-2"
                    >
                        Xem tất cả
                        <FontAwesomeIcon
                            icon={faChevronRight}
                            className="text-[10px]"
                        />
                    </Link>
                )}
            </div>
            {isRow ? (
                <MovieRow movies={movies} />
            ) : (
                <MovieGrid movies={movies} />
            )}
        </section>
    );
};

export default memo(MediaList);
