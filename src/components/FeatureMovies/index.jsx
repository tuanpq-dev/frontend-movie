import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faCircleInfo,
    faPlay,
    faVolumeHigh,
    faVolumeXmark,
} from "@fortawesome/free-solid-svg-icons";
import { HeroSkeleton } from "@components/Skeleton";
import { useKKMovie } from "@/hooks/useMovieData";

// Banner nằm dưới header trong suốt (header cao 68px, desktop 60px).
const HERO_CLASS =
    "-mt-[68px] h-[75vh] min-h-[460px] max-h-[680px] min-[1025px]:-mt-[60px] min-[1025px]:h-[56.25vw] min-[1025px]:max-h-[90vh] min-[1025px]:min-h-[560px]";

const YT_ORIGIN = "https://www.youtube.com";
const TRAILER_DELAY = 2500; // ms hiện ảnh tĩnh trước khi phát trailer
const TRAILER_START_TIMEOUT = 8000; // quá thời gian mà chưa phát được (bị chặn autoplay…) thì bỏ

// Chỉ tự phát trailer trên desktop và khi người dùng không tắt hiệu ứng chuyển động.
const canAutoplayTrailer = () =>
    window.matchMedia("(min-width: 1025px)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const buildTrailerSrc = (key) =>
    `${YT_ORIGIN}/embed/${key}?${new URLSearchParams({
        autoplay: "1",
        mute: "1",
        controls: "0",
        disablekb: "1",
        fs: "0",
        rel: "0",
        playsinline: "1",
        iv_load_policy: "3",
        enablejsapi: "1",
        origin: window.location.origin,
    })}`;

// Trailer YouTube nền: điều khiển qua postMessage (enablejsapi), không cần nạp IFrame API.
// Chỉ hiện iframe khi đã thực sự phát, lỗi/hết/không phát được thì quay về ảnh tĩnh.
const useBackgroundTrailer = (trailerKey, rootRef) => {
    const iframeRef = useRef(null);
    const startedRef = useRef(false);
    const [mounted, setMounted] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [done, setDone] = useState(false);
    const [muted, setMuted] = useState(true);

    const command = useCallback((func, args = []) => {
        iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func, args }),
            YT_ORIGIN,
        );
    }, []);

    useEffect(() => {
        if (!trailerKey || !canAutoplayTrailer()) return undefined;
        const timer = setTimeout(() => setMounted(true), TRAILER_DELAY);
        return () => clearTimeout(timer);
    }, [trailerKey]);

    // Nghe trạng thái player: 1 = đang phát, 0 = hết
    useEffect(() => {
        if (!mounted || done) return undefined;

        const handleMessage = (event) => {
            if (
                event.origin !== YT_ORIGIN ||
                event.source !== iframeRef.current?.contentWindow
            ) {
                return;
            }
            let data;
            try {
                data = JSON.parse(event.data);
            } catch {
                return;
            }
            if (data.event === "onError") {
                setDone(true);
                return;
            }
            const state =
                data.event === "onStateChange"
                    ? data.info
                    : data.info?.playerState;
            if (state === 1) {
                startedRef.current = true;
                setPlaying(true);
            } else if (state === 0) {
                setDone(true);
            }
        };

        const timeout = setTimeout(() => {
            if (!startedRef.current) setDone(true);
        }, TRAILER_START_TIMEOUT);

        window.addEventListener("message", handleMessage);
        return () => {
            clearTimeout(timeout);
            window.removeEventListener("message", handleMessage);
        };
    }, [mounted, done]);

    // Cuộn banner ra khỏi màn hình thì tạm dừng, quay lại thì phát tiếp
    useEffect(() => {
        const node = rootRef.current;
        if (!mounted || done || !node) return undefined;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!startedRef.current) return;
                command(entry.isIntersecting ? "playVideo" : "pauseVideo");
            },
            { threshold: 0.4 },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [mounted, done, command, rootRef]);

    const handleLoad = () => {
        // Đăng ký nhận sự kiện từ player
        iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
            YT_ORIGIN,
        );
    };

    const toggleMute = () => {
        command(muted ? "unMute" : "mute");
        setMuted(!muted);
    };

    return {
        iframeRef,
        showIframe: mounted && !done,
        visible: playing && !done,
        muted,
        toggleMute,
        handleLoad,
    };
};

const Hero = memo(({ movie }) => {
    const rootRef = useRef(null);
    // Danh sách không có trailer/mô tả, lấy thêm chi tiết (có cache, bấm vào phim sau đó không tải lại)
    const { data: detail } = useKKMovie(movie.slug);
    const trailer = useBackgroundTrailer(detail?.trailerKey, rootRef);

    const meta = [movie.year, movie.quality, movie.episodeCurrent, movie.time]
        .filter(Boolean)
        .join(" • ");
    const description =
        detail?.content ||
        movie.categories?.map((category) => category.name).join(" • ");

    return (
        <div
            ref={rootRef}
            className={`relative overflow-hidden bg-surface text-white ${HERO_CLASS}`}
        >
            <img
                src={movie.thumbUrl}
                alt={movie.name || "movie thumbnail"}
                className="absolute inset-0 h-full w-full object-cover"
                // React 18 chưa nhận prop fetchPriority (camelCase) nên dùng thuộc tính HTML viết thường
                // eslint-disable-next-line react/no-unknown-property
                fetchpriority="high"
                decoding="async"
                width={1280}
                height={720}
            />

            {trailer.showIframe && (
                <iframe
                    ref={trailer.iframeRef}
                    src={buildTrailerSrc(detail.trailerKey)}
                    title={`Trailer ${movie.name}`}
                    allow="autoplay; encrypted-media"
                    tabIndex={-1}
                    onLoad={trailer.handleLoad}
                    // scale để cắt viền đen và chữ của YouTube ở mép
                    className={`pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] w-full -translate-x-1/2 -translate-y-1/2 scale-[1.2] transition-opacity duration-700 ${
                        trailer.visible ? "opacity-100" : "opacity-0"
                    }`}
                />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface/80 via-surface/20 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-surface via-surface/60 to-transparent" />

            <div className="absolute bottom-[14%] left-4 right-4 max-w-[640px] sm:left-8 min-[1025px]:bottom-[24%] min-[1025px]:left-12">
                <h1 className="line-clamp-2 text-[clamp(2rem,9vw,3rem)] font-black leading-tight drop-shadow-xl min-[1025px]:text-6xl">
                    {movie.name}
                </h1>
                {movie.originName && (
                    <p className="mt-1 line-clamp-1 text-sm text-gray-300 sm:text-base">
                        {movie.originName}
                    </p>
                )}
                {meta && (
                    <p className="mt-3 text-sm font-medium text-gray-200">
                        {meta}
                    </p>
                )}
                {description && (
                    <p
                        className={`overflow-hidden text-sm leading-6 text-gray-100 drop-shadow transition-all duration-700 sm:text-base ${
                            trailer.visible
                                ? "mt-0 max-h-0 opacity-0"
                                : "mt-3 line-clamp-3 max-h-24 opacity-100"
                        }`}
                    >
                        {description}
                    </p>
                )}
                <div className="mt-5 flex items-center gap-3">
                    <Link
                        to={`/xem/${movie.slug}`}
                        className="flex h-11 items-center gap-2.5 rounded-md bg-white px-5 font-semibold text-surface transition-colors hover:bg-white/80 sm:px-7"
                    >
                        <FontAwesomeIcon icon={faPlay} />
                        Phát
                    </Link>
                    <Link
                        to={`/phim/${movie.slug}`}
                        className="flex h-11 items-center gap-2.5 rounded-md bg-surface-5/70 px-5 font-semibold text-white transition-colors hover:bg-surface-5/50 sm:px-6"
                    >
                        <FontAwesomeIcon icon={faCircleInfo} />
                        Thông tin khác
                    </Link>
                </div>
            </div>

            <div className="absolute bottom-[14%] right-0 flex items-center gap-3 min-[1025px]:bottom-[24%]">
                {trailer.visible && (
                    <button
                        type="button"
                        onClick={trailer.toggleMute}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 text-sm text-white transition-colors hover:bg-white/10"
                        aria-label={trailer.muted ? "Bật tiếng" : "Tắt tiếng"}
                    >
                        <FontAwesomeIcon
                            icon={trailer.muted ? faVolumeXmark : faVolumeHigh}
                        />
                    </button>
                )}
                {movie.lang && (
                    <span className="hidden border-l-[3px] border-white/80 bg-surface-4/60 py-1.5 pl-3 pr-10 text-sm text-white min-[1025px]:block">
                        {movie.lang}
                    </span>
                )}
            </div>
        </div>
    );
});

Hero.displayName = "Hero";

// movies: các phim ứng viên (đã normalize); mỗi lần vào trang chọn ngẫu nhiên một phim làm banner.
const FeatureMovies = ({ movies = [], loading = false }) => {
    const [pick] = useState(() => Math.random());

    if (loading && movies.length === 0) {
        return <HeroSkeleton className={HERO_CLASS} />;
    }

    if (!movies.length) {
        return null;
    }

    const movie = movies[Math.floor(pick * movies.length)];
    return <Hero key={movie.slug} movie={movie} />;
};

export default FeatureMovies;
