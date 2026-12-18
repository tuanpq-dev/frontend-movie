import Hls from "hls.js";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const MAX_MEDIA_RECOVERIES = 2;
const MAX_NETWORK_RETRIES = 3;
const STALL_TIMEOUT = 8000; // ms chờ dữ liệu trước khi tự gỡ kẹt
// giây: chỉ nhảy qua lỗ nhỏ khi ghép đoạn. Khoảng trống lớn hơn là phần phim chưa tải,
// nhảy qua sẽ làm mất phim (hls.js tự xử lý lỗ thật một cách an toàn).
const MAX_GAP_JUMP = 1;

// Phát m3u8 bằng hls.js; lỗi nghiêm trọng thì gọi onFatal để chuyển sang iframe embed.
// ref trỏ tới thẻ <video>; props còn lại (onPlay, onSeeked...) gắn thẳng lên <video>.
const HlsPlayer = forwardRef(function HlsPlayer(
    { src, onFatal, autoPlay = true, ...videoProps },
    ref,
) {
    const videoRef = useRef(null);
    useImperativeHandle(ref, () => videoRef.current, []);

    // true khi đang phát bằng hls.js: lỗi của <video> do hls.js tự xử lý/khôi phục
    const usingHlsRef = useRef(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) return undefined;

        if (Hls.isSupported()) {
            usingHlsRef.current = true;
            const hls = new Hls({
                enableWorker: true,
                maxBufferHole: 0.5,
                // stream KKPhim chỉ có một mức chất lượng (~3,5 Mbps): đệm trước nhiều hơn
                // để chịu được lúc mạng chập chờn, giới hạn phần đã xem để không tràn bộ nhớ
                maxBufferLength: 60,
                backBufferLength: 90,
            });

            // Lỗi nghiêm trọng: thử khôi phục vài lần rồi mới chuyển sang player dự phòng
            let mediaRecoveries = 0;
            let networkRetries = 0;
            hls.on(Hls.Events.ERROR, (_, data) => {
                if (!data.fatal) return;
                console.warn("[HlsPlayer]", data.type, data.details);
                if (
                    data.type === Hls.ErrorTypes.MEDIA_ERROR &&
                    mediaRecoveries < MAX_MEDIA_RECOVERIES
                ) {
                    mediaRecoveries += 1;
                    hls.recoverMediaError();
                    return;
                }
                if (
                    data.type === Hls.ErrorTypes.NETWORK_ERROR &&
                    networkRetries < MAX_NETWORK_RETRIES
                ) {
                    networkRetries += 1;
                    hls.startLoad(video.currentTime);
                    return;
                }
                onFatal?.();
            });

            // Kẹt (đang chờ dữ liệu) quá lâu: nhảy qua lỗ nhỏ nếu ngay phía trước đã có dữ liệu,
            // không thì tải lại từ vị trí hiện tại. Không can thiệp khi đang tua hoặc khi hls.js
            // vẫn đang tải đoạn tiếp theo (mạng chậm): tải lại lúc đó sẽ hủy đoạn đang tải dở.
            let stallTimer;
            const clearStall = () => clearTimeout(stallTimer);
            const checkStall = () => {
                if (video.paused || video.seeking || video.readyState >= 3)
                    return;
                if (hls.inFlightFragments.main?.frag) {
                    stallTimer = setTimeout(checkStall, STALL_TIMEOUT);
                    return;
                }
                const time = video.currentTime;
                for (let i = 0; i < video.buffered.length; i += 1) {
                    const start = video.buffered.start(i);
                    if (start > time && start - time <= MAX_GAP_JUMP) {
                        console.warn(
                            "[HlsPlayer] nhảy qua khoảng trống",
                            time,
                            start,
                        );
                        video.currentTime = start + 0.1;
                        return;
                    }
                }
                console.warn("[HlsPlayer] kẹt, tải lại tại", time);
                hls.startLoad(time);
            };
            const handleWaiting = () => {
                clearStall();
                stallTimer = setTimeout(checkStall, STALL_TIMEOUT);
            };
            video.addEventListener("waiting", handleWaiting);
            video.addEventListener("playing", clearStall);
            video.addEventListener("pause", clearStall);
            video.addEventListener("seeking", clearStall);

            hls.loadSource(src);
            hls.attachMedia(video);
            return () => {
                clearStall();
                video.removeEventListener("waiting", handleWaiting);
                video.removeEventListener("playing", clearStall);
                video.removeEventListener("pause", clearStall);
                video.removeEventListener("seeking", clearStall);
                hls.destroy();
            };
        }

        usingHlsRef.current = false;
        video.src = src;
        video.load();
        return () => {
            video.removeAttribute("src");
            video.load();
        };
    }, [src, onFatal]);

    return (
        <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full"
            controls
            autoPlay={autoPlay}
            playsInline
            onError={() => {
                if (!usingHlsRef.current) onFatal?.();
            }}
            {...videoProps}
        />
    );
});

export default HlsPlayer;
