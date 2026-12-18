# CLAUDE.md — frontend-movie

Web xem phim **Thúng Phim** (KLTN). React 18 + Vite 5 + Tailwind 3. Trang admin dùng Ant Design 5. UI người xem theo phong cách **Netflix** (nền gần đen, nhấn đỏ, hàng phim cuộn ngang, banner một phim có trailer). Trước 2026-11-24 theo RoPhim.

**Phạm vi người xem:** chỉ xem, lọc, tìm kiếm phim. Nguồn phim là **KKPhim** (`phimapi.com`). Phía người xem **không có** đăng nhập, yêu thích, bình luận, thanh toán. Backend riêng (`VITE_API_URL`) chỉ còn phục vụ admin và `/sign-in` cho admin. Ngoại lệ: **Xem chung** (Watch Party) cần kênh realtime: mặc định P2P WebRTC qua **Trystero** (không cần cấu hình), có env Supabase thì dùng Supabase Realtime. Xem [docs/WATCH_PARTY.md](docs/WATCH_PARTY.md).

## Quy tắc bắt buộc

1. **Không tạo token mới, không viết mã màu hex cứng** trong UI người xem. Dùng token có sẵn ở [tailwind.config.js](tailwind.config.js), xem bảng bên dưới. Chỉ thêm token khi thật sự chưa có mức tương đương, và phải cập nhật bảng trong file này.
2. **Không viết lại component, hook hay helper đã có.** Trước khi tạo mới, tra mục "Có sẵn" bên dưới, rồi mở rộng bằng props/variant thay vì tạo bản sao.
3. Dữ liệu phim: gọi qua hook `useKK*` trong `src/hooks/useMovieData.js` (có cache), các hook này dùng `kkGet` trong `libs/kkphim.js`. Mọi item đều đi qua `normalizeKKMovie`, nên component chỉ đọc shape đã chuẩn hóa. **Không dùng `apiClient` để gọi KKPhim** (nó gắn token đăng nhập vào header, sẽ lộ token cho bên thứ ba). `apiClient` chỉ dùng cho backend riêng (admin). Không gọi `axios`/`fetch` trực tiếp trong component.
4. Import bằng alias: `@/`, `@components/`, `@pages/`, `@libs/`, `@context/` (khai báo ở [vite.config.js](vite.config.js)).
5. Giữ kiểu xuống dòng (CRLF/LF) của file đang sửa. Code format theo Prettier, thụt 4 space.
6. Breakpoint desktop của header/layout là `min-[1025px]:`, giữ nhất quán.
7. **Hiệu năng** (đã từng là lỗi, đừng làm ngược lại):
   - Poster luôn hiển thị qua `PosterImage`, **không** dùng `<img src={movie.posterUrl}>` trực tiếp, vì ảnh gốc 200–800 KB.
   - Không thêm `backdrop-blur` lên vùng lớn hoặc phần tử sticky (gây giật khi cuộn và khi slide chạy).
   - `html` đang có `scroll-behavior: smooth`, nên muốn nhảy ngay phải dùng `behavior: "instant"` (`"auto"` vẫn cuộn mượt).
   - Section dưới màn hình thì tải lười bằng `useInView`.
   - Danh sách có phân trang/lọc thì dùng `keepPreviousData` thay vì hiện lại skeleton.
   - `body` và `#root` dùng `overflow-x: clip`, **không** đổi lại `hidden` (`hidden` biến chúng thành vùng cuộn riêng làm header sticky không bám).

## Design tokens (Tailwind)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `surface` | `#141414` | Nền trang, header khi cuộn, gradient phủ banner (`from-surface/90`). Chữ trên nút trắng (`bg-white text-surface`) |
| `surface-top` | `#181818` | Drawer menu mobile, panel nổi |
| `surface-2` | `#1F1F1F` | Card, dropdown, panel |
| `surface-3` | `#2A2A2A` | Hover nền, skeleton, nút phụ |
| `surface-4` / `surface-5` | `#333333` / `#4D4D4D` | Hover của `surface-3`, viền nhấn, nút "Thông tin khác" (`bg-surface-5/70`) |
| `surface-footer` | `#0B0B0B` | Footer |
| `primary` | `#E50914` | Màu nhấn duy nhất (nút chính, badge chất lượng, logo, icon) |
| `primary-hover` | `#F6121D` | Hover của `primary` |
| `primary-ink` | `#FFFFFF` | Chữ trên nền `primary` (**không** dùng trên nền trắng nữa) |
| `accent` | `#1667CF` | Badge tập/lồng tiếng trên card poster |
| `muted` | `#B3B3B3` | Chữ phụ (năm, thời lượng, meta, tên gốc) |
| `line` | `rgb(255 255 255 / .06)` | Viền mảnh |
| `font-sans` | Inter | Font mặc định (Google Fonts nạp trong [index.html](index.html)) |

- Trong CSS thuần dùng `theme("colors.surface.DEFAULT")`, ví dụ [carousel.css](src/components/FeatureMovies/carousel.css).
- Class tiện ích global ở [src/index.css](src/index.css): `.page-surface`, `.media-section`, `.card-hover`, `.skeleton-shimmer`, `.container`, `.scroll-row` (ẩn thanh cuộn ngang).
- Link điều hướng trên header: thường `text-gray-300`, active `font-semibold text-white` (kiểu Netflix, không dùng `primary`).
- Màu nhấn được giữ cố ý (không đổi sang token): màu like/reply/xóa trong `Comments/Comment.jsx` (component này hiện không dùng).
- Màu avatar ở Xem chung là `hsl(hue …)` sinh theo từng người (dữ liệu, không phải màu giao diện). Chấm trạng thái dùng `emerald-400` / `red-400` mặc định của Tailwind.

## Có sẵn — tái sử dụng, không viết lại

**Route người xem** ([src/main.jsx](src/main.jsx), layout `pages/Root.jsx`)

| Route | Trang | Ghi chú |
|---|---|---|
| `/` | `HomePage` | Banner (1 phim ngẫu nhiên trong 8 phim mới nhất v3) + các hàng ngang (`HOME_SECTIONS`, 18 phim/hàng), desktop chồng lên đáy banner (`-mt-[10vw]`) |
| `/phim/:slug` | `MovieDetail` | Thông tin, tập, trailer, phim liên quan (cùng thể loại đầu tiên) |
| `/xem/:slug?sv=&tap=` | `Watch` | `sv` = chỉ số server, `tap` = slug tập; hls.js, lỗi thì chuyển sang iframe `embed` |
| `/danh-sach/:slug` | `Catalog kind="list"` | `slug` thuộc `LIST_TYPES` |
| `/the-loai/:slug`, `/quoc-gia/:slug`, `/nam/:slug` | `Catalog kind="category" / "country" / "year"` | Bộ lọc tương ứng bị khóa (ẩn) |
| `/tim-kiem?keyword=` | `Catalog kind="search"` | |
| `/watch-party/:roomId?phim=&sv=&tap=` | `WatchParty` | Phòng xem chung. Query chỉ là gợi ý ban đầu, trạng thái host ghi đè. Tạo từ nút "Xem chung" ở Watch |

Bộ lọc và phân trang của `Catalog` nằm trên URL: `?category=&country=&year=&sort_lang=&sort_field=&page=`. Muốn thêm trang danh sách mới thì thêm `kind` vào `KIND_CONFIG` trong [Catalog.jsx](src/pages/Catalog.jsx), **không tạo trang mới**.

**Layout / điều hướng**
- `pages/Root.jsx`: Header, Outlet, Footer, ScrollToTop.
- `components/Header.jsx`: header sticky + drawer mobile. Ở đầu trang trong suốt (gradient), cuộn quá 8px thì nền `surface`; banner trang chủ kéo lên dưới header bằng `-mt-[68px]` / `-mt-[60px]`. Gồm dropdown `NavDropdown` (Thể loại / Quốc gia lấy từ API) và `NAV_LINKS`. Thêm mục menu thì sửa `NAV_LINKS`.
- `components/HeaderSearch.jsx`: ô tìm kiếm có gợi ý 6 phim (debounce 350ms); Enter hoặc "Xem tất cả" chuyển sang `/tim-kiem`. Props `className`, `onNavigate`.
- `components/ScrollToTop.jsx`, `components/Footer.jsx`.
- `components/Logo.jsx`: `Logo({ size: "md"|"lg", tagline, textClassName })` (biểu tượng cái thúng có nút play + chữ "THÚNG PHIM") và `LogoMark({ className })` (chỉ biểu tượng, màu theo `text-*`). Favicon là `public/logo.svg` (bản tĩnh cùng hình, mã màu viết trong file SVG). Đổi thương hiệu thì sửa ở đây, không viết logo riêng.
- `AdminRouter.jsx` + `shared/constants/Permission.js`: bảo vệ route admin, trang `/403`.

**Hiển thị phim** (tất cả nhận movie đã normalize)
- `components/FeatureMovies/index.jsx`: banner một phim (chọn ngẫu nhiên trong `movies`), props `movies`, `loading`. Gọi thêm `useKKMovie` để lấy mô tả + `trailerKey`; trên desktop sau 2,5 giây phát trailer YouTube nền (tắt tiếng, có nút bật tiếng), điều khiển bằng `postMessage` (`enablejsapi`), chỉ hiện khi đã thật sự phát; lỗi/hết/8 giây không phát được thì giữ ảnh. Cuộn ra khỏi màn hình thì tạm dừng. Không tự phát khi `prefers-reduced-motion` hoặc dưới 1025px. `react-multi-carousel` không còn được dùng.
- `components/MediaList/index.jsx`: `MediaList({ movies, title, viewAllTo, variant })`. `variant="grid"` (mặc định) là lưới poster; `variant="row"` là hàng cuộn ngang card 16:9, có nút ‹ › khi hover (desktop), nền trong suốt. `MovieGrid({ movies })` là lưới card 2→6 cột (dùng ở Catalog). Export `ROW_ITEM_CLASS`, `ROW_GUTTER_CLASS` (độ rộng card/lề của hàng, dùng chung với skeleton).
- `components/MediaList/MovieCard.jsx`: `MovieCard({ movie, variant })`. `"poster"` (mặc định): poster 2:3, badge chất lượng, badge `lang`/`episodeCurrent`, tên Việt + tên gốc. `"landscape"`: ảnh `thumbUrl` 16:9 qua `PosterImage`, tên phim trên ảnh, hover phóng to + hiện năm/ngôn ngữ/tập.
- `components/EpisodeList.jsx`: `EpisodeList({ movie, activeServer, activeEpisode, onSelect, disabled, serversOnly })` gồm tab server + lưới tập, link sang `/xem`; có `onSelect(serverIndex, episodeSlug)` thì hiện nút thay link. `showServerTabs={false}`: ẩn tab server khi trang cha tự có bộ chọn phiên bản. `serversOnly`: chỉ hiện các phiên bản (Vietsub/Thuyết minh…), bấm là sang tập đầu của server đó; chỉ có một server thì không hiện gì. Dùng cho phim lẻ.
- MovieDetail giữ phiên bản đang chọn (`serverIndex`): hàng "Phiên bản" (khi có từ 2 server, cả phim lẻ lẫn phim bộ) đổi đích của "Xem ngay" (`?sv=&tap=`) và danh sách tập bên dưới.
- **Phim lẻ (`movie.isSingle`) không hiện "Danh sách tập"** ở MovieDetail, Watch, WatchParty; thay bằng hàng "Phiên bản" (`EpisodeList serversOnly`) khi có từ 2 server.
- `components/HlsPlayer.jsx`: `<HlsPlayer ref src onFatal autoPlay {...videoProps} />` (hls.js, `ref` trỏ thẳng `<video>`). Dùng ở Watch và WatchParty, không viết player thứ hai. Phát cả quảng cáo KKPhim chèn trong playlist (người xem tự tua); **giữ hls.js ≥ 1.7**: bản 1.5 khai báo âm thanh với Chrome máy tính là HE-AAC (`mp4a.40.5`) trong khi stream là AAC-LC 44,1 kHz, gây lỗi tiếng (Android/iOS không bị). Không lọc bỏ đoạn nào theo đường dẫn hay `#EXT-X-DISCONTINUITY`: các đoạn `convertv9/…` quanh phút 3 **là chính phim** được mã hóa lại kèm chữ tài trợ in trên hình (mỗi đoạn một discontinuity, PTS bắt đầu lại từ 1,5), bỏ đi là mất ~24 giây phim; quảng cáo thật (vd `/v9/<hash>/segment_000N.ts`, 1920×1080) được chèn thêm, không thay phim. Lỗi nghiêm trọng: thử `recoverMediaError` (2 lần) / `startLoad` (3 lần) rồi mới gọi `onFatal` (player dự phòng); `onError` của `<video>` chỉ dùng khi phát HLS gốc. Đệm trước 60 giây (`maxBufferLength`), giữ lại 90 giây đã xem (`backBufferLength`). Chờ dữ liệu quá 8 giây (không tính lúc đang tua, và chờ tiếp nếu hls.js còn đang tải đoạn) thì nhảy qua lỗ **≤ 1 giây** hoặc `startLoad` tại chỗ; **không nới ngưỡng nhảy**: khoảng trống lớn là phần phim chưa tải, nhảy qua là mất phim (hls.js tự nhảy lỗ thật an toàn). Có `console.warn("[HlsPlayer] …")` để chẩn đoán.
- `components/WatchParty/`: `PartyPlayer` (player đồng bộ, ref `{ apply, getPlayback, setRate }`), `PartyPanel` (tab chat/người xem) + `Avatar({ nickname, hue })`.
- `components/MovieFilter.jsx`: `MovieFilter({ values, onChange(key, value), hidden })` là 5 select (thể loại, quốc gia, năm, ngôn ngữ, sắp xếp).
- `components/Pagination.jsx`: `Pagination({ currentPage, totalPages, onChange })`.
- `components/CircularProgressBar.jsx`: vòng điểm (dùng cho `tmdb.vote_average`).
- `components/PosterImage.jsx`: `PosterImage({ src, alt, widths=[240,360,480], sizes, className, loading })` resize qua proxy, có `srcSet`, lỗi thì quay về ảnh gốc.

**Trạng thái / modal**
- `components/Skeleton.jsx`: `RouteFallback`, `HeroSkeleton({ className })` (nhận class chiều cao từ banner), `MovieGridSkeleton({ title, count, variant })` (`variant="row"` giống hàng ngang), `DetailSkeleton`, `TableSkeleton`.
- `components/Toast/Toast.jsx`: `toast()`, `showSuccessToast()`, `showErrorToast()`.
- `context/ModalProvider.jsx`: `useModalContext().handlePlayTrailer(youtubeKey)` mở modal trailer. Key lấy từ `movie.trailerKey`.
- `context/UserContext.jsx`: `useUserContext()` (chỉ admin còn dùng).

**Dữ liệu**
- `libs/kkphim.js`:
  - Kết nối: `KK_API_URL`, `KK_IMAGE_CDN`, `KK_PAGE_SIZE` (24), `kkGet(pathWithQuery)`, `buildKKPath(path, params)` (bỏ tham số rỗng).
  - Ảnh: `getKKImageUrl`, `getResizedImageUrl(url, width)` (proxy `IMAGE_PROXY` = `https://i0.wp.com/`).
  - Chuẩn hóa: `getYoutubeKey`, `normalizeKKMovie`, `normalizeKKList`, `normalizeKKDetail`, `normalizeKKTaxonomy`.
  - Hằng số: `MOVIE_TYPE_LABEL`, `LIST_TYPES`, `SORT_LANG_OPTIONS`, `SORT_FIELD_OPTIONS`.
- `hooks/useMovieData.js`:
  - `useKKList(path, params, options)` trả `{ items, title, pagination{currentPage,totalPages,totalItems} }`.
  - `useKKNewest(page)`, `useKKSearch(keyword, params)`, `useKKMovie(slug)` (trả movie kèm `servers`).
  - `useKKCategories()`, `useKKCountries()`, `useKKYears()` trả `[{name, slug}]`, cache 1 giờ.
  - `useGenres` là hook của backend, chỉ admin dùng.
  - Mọi hook trả `{ data, loading, fetching, error }`.
- `hooks/useCachedResource.js` + `libs/requestCache.js` (`invalidateCache(prefix)`, `clearRequestCache`). Cache key của KKPhim có dạng `kk:<path?query>`.
  - Hook không bao giờ trả dữ liệu hay lỗi của key cũ khi key đổi.
  - Option `keepPreviousData: true` giữ dữ liệu cũ trong lúc tải; khi đó hook trả thêm `isPreviousData` để làm mờ nội dung (đang dùng ở Catalog).
- Xem chung:
  - `libs/watchParty/protocol.js`: hàm thuần, không phụ thuộc React hay transport: hằng số, `sanitize*` (mọi payload realtime phải qua đây), `expectedTime`, `needsResync`, `pickHost`, `isNewerHost`, `createRateLimiter`, `nearestRate`.
  - `libs/watchParty/room.js`: `createRoomId`, `buildRoomPath`, `loadIdentity`/`saveNickname` (clientId theo tab ở sessionStorage), `markKicked`/`wasKicked`. Nhẹ, không import Supabase.
  - `libs/watchParty/transport.js`: `createTransport({ roomId, profile, onEvent, onMembers, onStatus })` → `{ name, settleMs, send, leave }`, chọn `transportP2P.js` (Trystero, mặc định) hoặc `transportSupabase.js` (+ `supabase.js`) theo env. Import động nên không vào bundle chính. Đổi/thêm kênh truyền thì viết transport mới cùng interface, **không sửa hook**.
  - `hooks/useWatchParty.js`: `useWatchParty({ roomId, identity, getSnapshot, onRemoteState, onKicked })` trả `{ status, members, hostId, isHost, allowAll, canControl, messages, publishState, sendChat, transferHost, kick, setAllowAll }`.
- `hooks/useInView.js`: `const [ref, inView] = useInView({ rootMargin })`, khi đã vào viewport thì giữ `true` (dùng cho `HomeSection`).
- `libs/apiClient.js`, `libs/config.js`: chỉ dùng cho backend riêng/admin.
- Admin: `@crema/core/DataTable`, `@crema/core/Form/*`, `@crema/hook/useCallApi`, `shared/utils/*`.

**Shape movie sau `normalizeKKMovie`**: `_id, slug, name (tên Việt), originName (tên gốc), posterUrl, thumbUrl (URL đầy đủ), year, time, type, typeLabel, quality, lang, episodeCurrent, episodeTotal, status, content (đã bỏ HTML), trailerKey, actors[], directors[], categories[{name,slug}], countries[{name,slug}], voteAverage, view, isCinema`. `normalizeKKDetail` thêm `servers[{ name, episodes[{ name, slug, m3u8, embed }] }]` và `isSingle` (mọi server có ≤ 1 tập và là `type: single` hoặc tập "Full" hoặc tổng 1 tập; phim bộ mới ra tập 1 vẫn là `false`).

## API KKPhim (nguồn phim — đã tích hợp)

Tài liệu: https://kkphim.com/api-document. **Base URL `https://phimapi.com`**, tất cả là `GET`, trả JSON, không cần key. Đã gọi thử thật ngày 2026-10-17.

**Bộ lọc chung `?F`** (dùng cho mọi endpoint `/v1/api/...` dạng danh sách): `page` (mặc định 1), `limit` (mặc định 10, tối đa 64), `category` (slug thể loại), `country` (slug quốc gia), `year` (`2024` hoặc khoảng `2014,2024`), `sort_field` (`modified.time` | `_id` | `year`), `sort_type` (`desc` | `asc`), `sort_lang` (`vietsub` | `thuyet-minh` | `long-tieng`).

### Danh sách / mới cập nhật
| Endpoint | Ghi chú |
|---|---|
| `/danh-sach/phim-moi-cap-nhat?page=` | Item tối giản. Trả `items`, `pathImage`, `pagination{totalItems,totalItemsPerPage,currentPage,totalPages}` |
| `/danh-sach/phim-moi-cap-nhat-v2?page=` | Như trên, thêm `tmdb`, `imdb`, `episode_current` |
| `/danh-sach/phim-moi-cap-nhat-v3?page=` | Đầy đủ nhất: thêm `type`, `time`, `quality`, `lang`, `sub_docquyen`, `category[]`, `country[]`. **Ưu tiên dùng bản này** |
| `/v1/api/home?page=` | Phim hiển thị trang chủ KKPhim trong ngày |
| `/v1/api/danh-sach?F` | Phim mới, có lọc |
| `/v1/api/danh-sach/{type}?F` | `type`: `phim-le` \| `phim-bo` \| `hoat-hinh` \| `tv-shows` \| `phim-chieu-rap` \| `phim-vietsub` \| `phim-thuyet-minh` \| `phim-long-tieng` (đã thử, đều chạy). Bản cũ `/danh-sach/{type}?page=` cũng có |

### Chi tiết phim
| Endpoint | Ghi chú |
|---|---|
| `/phim/{slug}` | Trả `{ movie, episodes }`. Ảnh là URL đầy đủ |
| `/phim/id/{_id}` | Như trên, tra theo `_id` (khớp route `/info/:id`, `/watch/:id` hiện tại) |
| `/tmdb/{movie\|tv}/{tmdbId}`, `/imdb/title/{imdbId}` | Như trên, tra theo id TMDB/IMDB |
| `/v1/api/phim/{slug}` | Trả `data.item` với `episodes` nằm trong item; ảnh là đường dẫn tương đối |
| `/v1/api/phim/{slug}/images` | Backdrop/poster từ TMDB (`image_sizes`, `images[]`) |
| `/v1/api/phim/{slug}/peoples` | Diễn viên/đạo diễn từ TMDB (`profile_sizes`, `peoples[]`) |
| `/v1/api/phim/{slug}/keywords` | Từ khóa TMDB |

Trường của `movie`: `_id, name, slug, origin_name, content, type (single|series|hoathinh|tvshows), status (ongoing|completed|trailer), thumb_url, poster_url, trailer_url, time, episode_current, episode_total, quality, lang, year, view, actor[], director[], category[{id,name,slug}], country[{id,name,slug}], tmdb{id,type,vote_average,vote_count}, imdb{id}, chieurap, sub_docquyen, showtimes, notify`.

`episodes[]`: `{ server_name (vd "Vietsub", "Thuyết Minh"), server_data: [{ name, slug, filename, link_embed, link_m3u8 }] }`.

### Phân loại / tìm kiếm
| Endpoint | Ghi chú |
|---|---|
| `/the-loai` | `data.items[{_id,name,slug}]` |
| `/v1/api/the-loai/{slug}?F` | Phim theo thể loại |
| `/quoc-gia` | `data.items[{_id,name,slug}]` |
| `/v1/api/quoc-gia/{slug}?F` | Phim theo quốc gia |
| `/nam-phat-hanh` | `data.items[{year}]`, từ năm nay về 1911 |
| `/v1/api/nam/{year}?F` | Phim theo năm |
| `/v1/api/tim-kiem?keyword=&F` | Tìm theo tên Việt và tên gốc |

Response của `/v1/api/...` dạng danh sách: `data.items`, `data.params.pagination{totalItems,totalItemsPerPage,currentPage,totalPages}`, `data.titlePage`, `data.seoOnPage`, `data.APP_DOMAIN_CDN_IMAGE` (`https://phimimg.com`).

### Ảnh & video
- **Ảnh**: `thumb_url` là ảnh **ngang** (thường 780×439, khoảng 60 KB), `poster_url` là ảnh **dọc** và rất lớn (1440×2160 trở lên, tới 800 KB). `wsrv.nl` chặn domain phimimg; `phimapi.com/image.php` trả 404; `i0.wp.com` hoạt động (đã chọn dùng). `/v1/api/*` trả đường dẫn tương đối (`uploads/movies/...webp`), cần ghép thành `https://phimimg.com/` + path. `/phim/*` và `phim-moi-cap-nhat-v2/v3` trả URL đầy đủ. Viết **một** helper chuẩn hóa: nếu bắt đầu bằng `http` thì giữ nguyên, ngược lại ghép CDN.
- **Video**: `link_m3u8` phát trực tiếp bằng `hls.js` (đã có trong `pages/Watch.jsx`). `link_embed` là player iframe dự phòng.
- **TMDB**: `https://image.tmdb.org/t/p/{size}/...`. Backdrop: `w300|w780|w1280|original`; poster: `w92…w780|original`; profile: `w45|w185|h632|original`.

### Khác biệt so với backend hiện tại (cần lớp chuyển đổi)
| Backend riêng (`/api/movies`) | KKPhim |
|---|---|
| `originName` | `origin_name` (tên gốc); `name` là tên tiếng Việt |
| `posterUrl`, `thumbUrl` (tên file / URL) | `poster_url`, `thumb_url` |
| `genres[{nameGenre}]` | `category[{name, slug}]` |
| `type: single \| series` | thêm `hoathinh`, `tvshows` |
| `episodes[{video}]` một server | `episodes[server].server_data[{name, link_m3u8}]` nhiều server |
| `trailer` là key YouTube | `trailer_url` là URL YouTube đầy đủ (cần tách `v=`) |

Đã thực hiện: `normalizeKKMovie()` trong `libs/kkphim.js`, hook trong `hooks/useMovieData.js`. CORS của `phimapi.com` và các stream m3u8 đều trả `Access-Control-Allow-Origin: *` (đã kiểm tra), nên gọi thẳng từ trình duyệt được.

## Ghép API với chức năng

| Chức năng | Trang/component hiện có | API KKPhim | Ghi chú |
|---|---|---|---|
| Banner slider trang chủ | `FeatureMovies` | `/danh-sach/phim-moi-cap-nhat-v3?page=1` (lấy ~8 phim) | Dùng `thumb_url` làm nền, `poster_url` cho dải thumbnail |
| Section "Phim lẻ / Phim bộ / Hoạt hình" | `HomePage` → `MediaList` | `/v1/api/danh-sach/{phim-le\|phim-bo\|hoat-hinh}?limit=12` | Mỗi section một request, bỏ việc lọc ở client |
| Section theo quốc gia (Hàn, Trung, Âu Mỹ…) | `MediaList` | `/v1/api/quoc-gia/{han-quoc\|trung-quoc\|au-my}?limit=12` | Lộ trình bước 4 |
| Section "Chủ đề" | (chưa làm) | `/the-loai` + `/v1/api/the-loai/{slug}` | Lộ trình bước 4 |
| Phim chiếu rạp | `MediaList` | `/v1/api/danh-sach/phim-chieu-rap?limit=12` | |
| Badge PĐ/LT/tập trên card | `MovieCard` | Trường `lang`, `episode_current`, `quality` (có ở v3 và v1) | Lộ trình bước 2 |
| Trang Phim lẻ / Phim bộ / Hoạt hình | `Catalog kind="list"` | `/v1/api/danh-sach/{type}?page=&F` | Thêm phân trang theo `pagination` |
| Menu Thể loại / Quốc gia / Năm | `Header` (`NavDropdown`) | `/the-loai`, `/quoc-gia`, `/nam-phat-hanh` | Cache dài (`staleTime` lớn) |
| Trang lọc theo thể loại/quốc gia/năm | `Catalog kind="category/country/year"` | `/v1/api/the-loai/{slug}`, `/quoc-gia/{slug}`, `/nam/{year}` + `?F` | |
| Ô tìm kiếm gợi ý | `HeaderSearch` | `/v1/api/tim-kiem?keyword=&limit=6` | Giữ debounce 350ms |
| Trang tìm kiếm | `Catalog kind="search"` | `/v1/api/tim-kiem?keyword=&page=&F` | |
| Chi tiết phim | `MovieDetail` (`/phim/:slug`) | `/phim/id/{id}` hoặc `/phim/{slug}` | Diễn viên lấy từ `actor[]` hoặc `/v1/api/phim/{slug}/peoples` (có ảnh) |
| Điểm đánh giá | `CircularProgressBar` | `tmdb.vote_average` | |
| Trailer | `ModalProvider.handlePlayTrailer` | `trailer_url` (tách key YouTube) | |
| Xem phim / chọn tập / chọn server | `Watch` (`/xem/:slug`) | `episodes[].server_data[].link_m3u8` (dự phòng `link_embed`) | Thêm tab server (Vietsub/Thuyết minh) |
| Ảnh backdrop chất lượng cao | `MovieDetail`, `FeatureMovies` | `/v1/api/phim/{slug}/images` | Tùy chọn |
| Phim liên quan | `MovieDetail` | `/v1/api/the-loai/{category[0].slug}?limit=12` | |

**Đã bỏ khỏi phía người xem** (theo yêu cầu: chỉ xem/lọc/tìm): đăng nhập, yêu thích, bình luận, thanh toán VNPay. **Top 10 theo lượt xem**: KKPhim không sắp xếp theo `view` được, nên chưa làm.

## Nợ kỹ thuật đã biết (sửa khi đụng tới, đừng nhân bản thêm)

- **File không còn dùng ở phía người xem** (chưa xóa vì có thể cần lại): `components/AuthModal.jsx`, `components/Comments/`, `components/PaymentModal.jsx`, `components/ChangePasswordModal.jsx`, `libs/api.js`, `pages/UserProfile.jsx`, `pages/VNPayReturn.jsx` (route `/profile`, `/VnPayReturn` vẫn còn trong router), `pages/SignUp.jsx`. `pages/SignIn.jsx` vẫn cần để admin đăng nhập.
- Chưa đổi sang token: SignIn, SignUp, UserProfile, ChangePasswordModal (bộ màu teal `#384d6c`/`#77dae6`), PaymentModal (nền sáng), Toast, Spinner, Admin.
- File thừa: `pages/Admin/Movie/ManageMovie.jsx` (router dùng `ManageMovie2`), `pages/SchoolWarehouse/...`. `libs/constants.js` (`TABS`, `MEDIA_TABS`) trỏ API ngoài cũ, hiện không dùng.
- Admin vẫn quản lý phim của backend riêng, không liên quan đến dữ liệu KKPhim đang hiển thị.

## Nhật ký thay đổi UI

- **2026-10-17, bước 1 (token):** thêm bảng màu RoPhim + font Inter vào Tailwind. Thay mã hex trong 18 file người xem (Root, Header*, HeaderSearch, FeatureMovies, MediaList, MovieCard, Footer, AuthModal, Comments, Skeleton, ScrollToTop, ModalProvider, MovieDetail, Watch, index.css, carousel.css). Tập đang chọn ở Watch đổi từ xanh lá sang `primary`.
- **2026-10-17, tích hợp KKPhim:**
  - Thêm `libs/kkphim.js`, các hook `useKK*`, trang `Catalog`, các component `MovieFilter`, `Pagination`, `EpisodeList`.
  - Viết lại `HomePage`, `MovieDetail`, `Watch`, `Header` (bỏ nút Thành viên/AuthModal, thêm dropdown Thể loại/Quốc gia), `HeaderSearch`, `MovieCard` (kiểu RoPhim), `MediaList`.
  - Đổi route: `/info/:id` → `/phim/:slug`, `/watch/:id` → `/xem/:slug`, `/movie|/tv|/cartoon` → `/danh-sach/:slug`, `/search` → `/tim-kiem`. Bỏ `/favorite`.
  - Xóa `SingleMovie`, `TVSeries`, `CartoonMovie`, `SearchPage`, `FavoriteList`, `HeaderLogined`.
- **2026-10-17, tối ưu hiệu năng:**
  - Poster resize qua i0.wp.com bằng `PosterImage`: một section 12 phim giảm từ 2,8 MB xuống 517 KB.
  - Sửa `useCachedResource` hiện nhầm phim cũ khi chuyển trang.
  - Catalog giữ kết quả cũ (làm mờ) khi đổi trang/lọc.
  - Section trang chủ tải lười: từ 8 request lúc vào trang xuống còn khoảng 3.
  - Banner chỉ ưu tiên ảnh đầu; bỏ blur ở banner và header; ScrollToTop nhảy ngay thay vì cuộn mượt từ cuối trang; Watch tự cuộn lên player khi đổi tập.
  - Bỏ font weight 800 không dùng; thêm preconnect tới phimapi/phimimg.
- **2026-10-22, Xem chung (Watch Party):**
  - Thêm `@supabase/supabase-js` và `nanoid` (cài bằng `--legacy-peer-deps` vì `react-intl` xung đột peer `@types/react` từ trước).
  - Tách `HlsPlayer` khỏi `Watch.jsx`. Thêm nút "Xem chung" ở Watch, `onSelect` cho `EpisodeList`, route `/watch-party/:roomId`, `.env.example`, `docs/WATCH_PARTY.md`.
\1- **2026-10-22, Xem chung không cần Supabase:** thêm `trystero` (P2P WebRTC, relay Nostr công cộng để tìm nhau) làm transport mặc định; tách hook khỏi Supabase qua `transport.js`. Host trùng `epoch` thì người vào phòng trước thắng (tránh người mới vào cướp host khi P2P chưa nối xong). Đã chạy E2E bằng 2 Chrome headless: 19/19 kịch bản pass.\n- **2026-11-24, giao diện kiểu Netflix (bước 1–3):**
  - Đổi giá trị token sang bảng màu Netflix (`primary` đỏ, `primary-ink` trắng). Header trong suốt ở đầu trang, có nền khi cuộn; sửa header sticky không bám (`overflow-x: clip`).
  - `MediaList variant="row"`, `MovieCard variant="landscape"`, skeleton dạng hàng; trang chủ chuyển sang hàng ngang.
  - Banner một phim + trailer nền thay slider; xóa `FeatureMovies/Movie.jsx` và `carousel.css`.
- **2026-11-24, phim lẻ + đổi tên:** phim lẻ bỏ "Danh sách tập", thêm hàng "Phiên bản". Đổi tên trang thành "Thúng Phim", logo mới (`Logo.jsx`, `public/logo.svg`); bỏ các link favicon PNG cũ khỏi `index.html` (ảnh apple-touch-icon và `manifest.json` vẫn là logo cũ). Sửa ảnh nền trang chi tiết đè lên khung "Nội dung phim".
- **2026-12-18, khựng + mất đoạn phim:** stall handler của `HlsPlayer` từng nhảy qua khoảng trống tới 15 giây (bỏ qua phần phim chưa tải) và gọi `startLoad` cả khi đang tua (hủy đoạn đang tải dở). Giảm ngưỡng còn 1 giây, bỏ qua lúc tua/đang tải, đệm 60 giây. Đã kiểm tra PTS toàn bộ 1830 đoạn của một phim: nguồn không thiếu đoạn nào. Stream chỉ có một mức 1080p ~3,5 Mbps, nên mạng yếu hơn mức đó vẫn khựng sau mỗi lần tua (giới hạn của nguồn).
- **2026-11-24, lỗi tiếng + chọn phiên bản:** nâng `hls.js` 1.5.15 → 1.7.4 (khai báo đúng codec AAC-LC, phát qua quảng cáo không lỗi tiếng; đã thử lọc bỏ "quảng cáo" nhưng đoạn bị lọc thực ra là phim có chữ tài trợ, gây mất ~23 giây phim và đứng hình nên bỏ). Trang chi tiết chọn được Vietsub/Thuyết minh trước khi bấm "Xem ngay".
- Trước đó (chưa commit): modal trailer chuyển từ `react-youtube` sang iframe; thêm ScrollToTop; HeaderSearch có dropdown gợi ý.

## Lộ trình kiểu Netflix

1. ~~Token màu + header trong suốt~~ (xong).
2. ~~Hàng ngang + card 16:9 có hover~~ (xong).
3. ~~Banner một phim + trailer nền~~ (xong).
4. Chưa làm: trang chi tiết mở dạng modal trên trang chủ (background location trong router), hàng "Đang xem dở" lưu bằng localStorage (cần xác nhận vì phía người xem không có tính năng cá nhân), trang xem toàn màn hình + nút tập tiếp theo. "Top 10" chưa có nguồn dữ liệu.

## Lệnh

- `npm run dev`, `npm run build`, `npm run lint`, `npm test` (node:test cho `libs/watchParty/protocol.test.js`)
- Biến môi trường: `VITE_API_URL` (backend riêng cho admin, mặc định `http://localhost:8080`). KKPhim không cần biến môi trường. `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` là **tùy chọn** cho Xem chung (không có thì dùng P2P; chỉ anon key, xem `.env.example`).
- `npm install` cần `--legacy-peer-deps` (xung đột peer có sẵn của `react-intl`).
