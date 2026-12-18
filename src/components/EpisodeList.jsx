import { useState } from "react";
import { Link } from "react-router-dom";

const pillClass = (active) =>
    `rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        active
            ? "bg-primary text-primary-ink"
            : "bg-surface-3 text-white hover:bg-surface-4"
    }`;

// Chọn server + tập; mặc định link sang /xem/:slug?sv=&tap=.
// Có onSelect(serverIndex, episodeSlug) thì hiện nút thay cho link (dùng ở phòng xem chung).
// serversOnly: chỉ hiện các phiên bản (server), bấm là sang tập đầu của server đó; dùng cho phim lẻ.
// Phim chỉ có một server thì không hiện gì.
// showServerTabs=false: ẩn tab server (trang cha tự hiện bộ chọn phiên bản, truyền activeServer xuống).
const EpisodeList = ({
    movie,
    activeServer = 0,
    activeEpisode,
    onSelect,
    disabled = false,
    serversOnly = false,
    showServerTabs = true,
}) => {
    const [serverIndex, setServerIndex] = useState(activeServer);
    const servers = movie.servers || [];
    const server = servers[serverIndex] || servers[0];

    if (serversOnly) {
        if (servers.length < 2) return null;
        return (
            <div className="flex flex-wrap gap-2">
                {servers.map((item, index) => {
                    const first = item.episodes[0];
                    if (!first) return null;
                    const className = pillClass(index === activeServer);
                    return onSelect ? (
                        <button
                            key={item.name}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelect(index, first.slug)}
                            className={className}
                        >
                            {item.name}
                        </button>
                    ) : (
                        <Link
                            key={item.name}
                            to={`/xem/${movie.slug}?sv=${index}&tap=${first.slug}`}
                            className={className}
                        >
                            {item.name}
                        </Link>
                    );
                })}
            </div>
        );
    }

    if (!server) {
        return <p className="text-sm text-muted">Phim chưa có tập nào.</p>;
    }

    return (
        <div>
            {showServerTabs && servers.length > 1 && (
                <div className="mb-4 flex flex-wrap gap-2">
                    {servers.map((item, index) => (
                        <button
                            key={item.name}
                            type="button"
                            onClick={() => setServerIndex(index)}
                            className={pillClass(index === serverIndex)}
                        >
                            {item.name}
                        </button>
                    ))}
                </div>
            )}
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 min-[1025px]:grid-cols-8 xl:grid-cols-10">
                {server.episodes.map((episode) => {
                    const isActive =
                        serverIndex === activeServer &&
                        episode.slug === activeEpisode;
                    const className = `block w-full truncate rounded-lg px-2 py-2 text-center text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        isActive
                            ? "bg-primary font-semibold text-primary-ink"
                            : "bg-surface-3 text-white hover:bg-surface-4"
                    }`;
                    return (
                        <li key={episode.slug}>
                            {onSelect ? (
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() =>
                                        onSelect(serverIndex, episode.slug)
                                    }
                                    className={className}
                                >
                                    {episode.name}
                                </button>
                            ) : (
                                <Link
                                    to={`/xem/${movie.slug}?sv=${serverIndex}&tap=${episode.slug}`}
                                    className={className}
                                >
                                    {episode.name}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default EpisodeList;
