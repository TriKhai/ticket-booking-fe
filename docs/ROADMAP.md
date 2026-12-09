# Roadmap FE

Mỗi mục làm trên một nhánh `feature/<mã>-<tên>` tách từ `develop`. Xong mục nào commit mục đó, rồi `git push -u origin <nhánh>` và mở PR vào `develop`
(giống repo BE). Xong một mốc thì PR `develop` → `main`. Repo: GitHub `ticket-booking-fe` (đưa lên 2026-12-08).
"Xong" nghĩa là: đạt mọi tiêu chí chấp nhận, `npm run check` xanh, đã chạy thử với BE thật.
Gọi Claude làm một mục: `/feature F1`.

| Mã | Việc | Phụ thuộc BE | Trạng thái |
|---|---|---|---|
| F0 | Khung dự án, quy trình, kiểm tra kết nối BE | Danh mục (2.1b) ✅ | ✅ Xong (2026-12-07) |
| F1 | Đăng ký / đăng nhập / đăng xuất, tự refresh token | Auth (Mốc 1) ✅ | 🔄 chờ chạy thử trình duyệt |
| U1 | Giao diện: bộ màu sáng/tối, component dùng chung, làm lại các trang hiện có | – | ✅ Xong (2026-12-08) |
| U2 | Thông báo theo màu (xanh lá / đỏ / vàng), lỗi kỹ thuật thành cảnh báo dễ hiểu | – | ✅ Xong (2026-12-09) |
| F2 | Menu theo role, chặn trang theo role | F1 | ✅ Xong (2026-12-08) |
| F3 | ORGANIZER: danh sách event của tôi (phân trang) | 2.2 ✅ | ✅ Xong (2026-12-08) |
| F4 | ORGANIZER: tạo / xem / sửa event, publish, huỷ, hạng vé | 2.2 ✅ | ✅ Xong (2026-12-08) |
| F5 | ADMIN: quản lý địa điểm, đổi role user | 2.0 ✅, 2.1b ✅ | ✅ Xong (2026-12-08) |
| F6 | Trang công khai: danh sách + tìm kiếm event | 2.3 ✅ (BE PR #7) | ✅ Xong (2026-12-08) |
| F7a | Chọn vé, giữ chỗ, đếm ngược, đơn của tôi, huỷ giữ chỗ | Mốc 3 ✅ (BE PR #12) | ✅ Xong (2026-12-09) |
| F7b | Thanh toán VNPay, kết quả thanh toán, hoàn tiền khi huỷ sự kiện | Mốc 4 ✅ (BE PR #13) | ✅ Xong (2026-12-09) |
| F8 | Vé QR của tôi, màn soát vé cho STAFF | Mốc 5 ✅ (BE PR #14) | ✅ Xong (2026-12-09) |
| F9 | Đồng bộ API mới: `/venues` phân trang, role STAFF, `active`, 401 có `code` (bị thay phiên / bị khoá) | BE `feature/m2-admin-gaps` | ✅ Xong (2026-12-09) |
| F10 | Tài khoản: sửa họ tên, đổi mật khẩu, quên / đặt lại mật khẩu | như trên | ✅ Xong (2026-12-09) |
| F11 | ORGANIZER: lọc danh sách, xoá nháp, sửa / xoá hạng vé, phân công nhân viên | như trên | ✅ Xong (2026-12-09) |
| F12 | STAFF: sự kiện được giao | như trên | ✅ Xong (2026-12-09) |
| F13 | ADMIN: tổng quan, người dùng (tìm, khoá, đổi role), sự kiện, địa điểm (ẩn / xoá), thể loại | như trên | ✅ Xong (2026-12-09) |
| P1 | Tách code theo trang: trang cần đăng nhập / theo role chỉ tải khi vào, trang lỗi khi tải hỏng | – | ✅ Xong (2026-12-09) |

---

## F0 – Khung dự án ✅

- [x] Vite + React + TS, Tailwind 4, React Router 8, oxlint. `npm run check` xanh.
- [x] Vite proxy `/api` → `localhost:8080` (BE không bật CORS).
- [x] `src/api/client.ts` (`request`, `ApiError`), `src/api/types.ts` khớp DTO BE, `useApi`, `ErrorBox`, `Layout`.
- [x] Trang chủ gọi `GET /categories`, `GET /venues`, hiện đủ loading / error / success.
- [x] Quy trình: `CLAUDE.md`, `docs/`, `.claude/settings.json` (quyền + hook lint), lệnh `/feature`, `/sync-api`.
- [ ] Chạy thử với BE thật: thấy 5 thể loại trên trang chủ.

## F1 – Xác thực (code xong 2026-12-07, chờ chạy thử trên trình duyệt)

Tiêu chí chấp nhận (✔ = đã kiểm bằng máy, 👀 = cần bạn chạy thử trên trình duyệt):
- [ ] 👀 Trang `/register`, `/login`: form có kiểm tra cơ bản, hiện lỗi từng ô từ `VALIDATION_FAILED`, lỗi
      `EMAIL_ALREADY_USED` / `INVALID_CREDENTIALS` hiện thành câu dễ hiểu. Nút khoá khi đang gửi.
      *(BE trả đúng các mã lỗi này qua proxy: đã kiểm bằng curl.)*
- [x] ✔ Đăng nhập xong gọi `/users/me`, lưu user hiện tại trong React Context (`AuthProvider`, `useAuth()`).
- [x] ✔ `request()` tự gắn `Authorization`. Gặp 401 → gọi `/auth/refresh` **đúng 1 lần dù nhiều request cùng lỗi**
      (single-flight), rồi gọi lại request ban đầu. Refresh lỗi → xoá phiên, báo AuthProvider **1 lần** → về `/login`.
      *(Harness chạy module FE thật với BE thật: 3 request cùng 401 → 1 lần refresh, 6 lần /users/me, 3 thành công.)*
- [ ] 👀 Tải lại trang (F5) vẫn còn đăng nhập.
- [ ] 👀 Đăng xuất gọi `/auth/logout`, xoá token.
- [ ] 👀 Hai tab F5 cùng lúc không bị đăng xuất (Web Locks; Node không có `navigator.locks` nên chỉ kiểm được trên trình duyệt).
- [x] Ghi quyết định vào `DECISIONS.md` (D5, D7, D8).

## U1 – Giao diện ✅ (2026-12-08)

Ý tưởng chủ đạo: **tấm vé** (cuống vàng, đường xé nét đứt, 2 vết khuyết tròn, mã vạch). Quyết định: D9.
- [x] Bộ màu dạng biến CSS trong `index.css` (`bg-surface`, `text-muted`, `bg-accent`...), có cả **sáng và tối**.
      Chưa chọn thì theo hệ điều hành; nút mặt trăng/mặt trời trên header lưu lựa chọn (`localStorage tb.theme`).
- [x] Font hệ thống (không tải font ngoài). Favicon + logo hình vé.
- [x] Component dùng chung: `ui/Button` + `ui/buttonClass` (dùng cho cả `<Link>`), `ui/Skeleton`, `ui/Spinner`,
      `icons.tsx` (SVG tự vẽ, icon theo mã thể loại), `Barcode`, `Logo`, `ThemeToggle`, `UserMenu`, `AuthShell`.
- [x] Header dính khi cuộn, link "Bỏ qua menu" cho bàn phím, menu tài khoản (avatar chữ cái, email, role, đăng xuất), footer.
- [x] `FormField`: nút hiện/ẩn mật khẩu, dòng gợi ý (`hint`). `ErrorBox` có icon, nút Thử lại.
- [x] Trang chủ: banner + tấm vé hiện **số liệu thật** từ BE (số thể loại / địa điểm / thành phố), ô thể loại có icon,
      danh sách địa điểm, khung chờ (skeleton) thay chữ "Đang tải...".
- [x] Đăng nhập / Đăng ký trong khung tấm vé (`AuthShell`). Trang 404 hình cuống vé.
- [x] Kiểm bằng ảnh chụp Chrome headless: desktop + điện thoại (390px), sáng + tối, đã đăng nhập (giả lập API), lỗi form.
- [x] Tôn trọng "giảm chuyển động" của hệ điều hành (`motion-reduce:`), focus bàn phím luôn thấy rõ.

## P1 – Tách code theo trang ✅ (2026-12-09)

Nhánh `feature/p1-lazy-routes` (từ `feature/f8-tickets-checkin`). Quyết định: D23.

- [x] Trang công khai (trang chủ, sự kiện, chi tiết, đăng nhập, đăng ký, 404) vẫn trong gói chính. 21 route còn lại dùng `lazy`
      qua hàm `page()` trong `router.tsx` → mỗi file trang thành một file JS riêng. Gói chính **516 → 390 kB** (gzip 148 → 120 kB), hết cảnh báo 500 kB.
- [x] Mở thẳng trang lazy (gõ URL, F5): khung xám `PageSkeleton` trong Layout (vẫn còn menu), không trắng trang.
- [x] Chuyển trang sang trang chưa tải: thanh mảnh chạy ở mép trên header (`useNavigation`), có `motion-reduce`.
- [x] Tải file trang thất bại (mạng rớt, web vừa cập nhật) / trang lỗi khi vẽ: `RouteErrorPage` vàng, chữ dễ hiểu, nút "Tải lại trang".
- [x] Chạy thử Chrome headless trên **bản build** (`vite preview`) + BE `develop`: 11/11 (tải đúng file khi cần, chặn mạng file trang,
      mạng chậm 1,5 giây, đủ 4 role), 0 lỗi console, không có cảnh báo thiếu `HydrateFallback`.

## F8 – Vé điện tử (QR) và soát vé ✅ (2026-12-09)

Nhánh `feature/f8-tickets-checkin` (từ `feature/f7b-payment`). BE: Mốc 5 (PR #14). Quyết định: D22.

- [x] **Vé của tôi** `/tickets` (menu khách + menu tài khoản mọi role): gom theo sự kiện, xếp theo giờ diễn, trạng thái
      Chưa sử dụng / Đã vào cổng (+ giờ) / Đã huỷ. Nút **Mã QR** → hộp ảnh QR (tải bằng token) + mã chữ có nút sao chép.
- [x] Trang đơn đã thanh toán có mục **Vé điện tử** (vé của đúng đơn đó).
- [x] **Soát vé** `/checkin/:eventId` cho ORGANIZER (nút "Soát vé" trên trang sự kiện) và STAFF ("Mở màn hình soát vé").
      Camera (BarcodeDetector, nếu trình duyệt có) + ô nhập cho máy quét cầm tay. Thẻ kết quả lớn: Mời vào / Vé đã được dùng /
      Vé của sự kiện khác / Vé không hợp lệ / Vé đã bị huỷ / không được phân công; lỗi mạng → vàng + kiểm tra lại. Bíp + rung. Nhật ký trong trang.
- [x] Chạy thử Chrome headless với BE `develop` (Mốc 5), vé phát hành qua IPN tự ký: 15/15, sáng + tối + 390px, 0 lỗi console.
      Camera thử bằng BarcodeDetector + getUserMedia giả (Chrome Linux không có API thật): mỗi QR chỉ gửi 1 lần dù camera thấy liên tục.
- [ ] Bạn tự thử camera thật 1 lần trên điện thoại Android (Chrome) qua https (vd ngrok tới cổng 5173).
- [x] Gói JS vượt 500 kB (516 kB, gzip 148 kB) → Vite cảnh báo. Đã làm ở P1: tách code theo trang.

## F7b – Thanh toán VNPay ✅ (2026-12-09)

Nhánh `feature/f7b-payment` (từ `develop`). BE: Mốc 4 (PR #13). Quyết định: D21.

- [x] Nút **Thanh toán** trên đơn đang giữ → `POST /bookings/{id}/payment-url` → chuyển trình duyệt sang VNPay.
      `BOOKING_NOT_PAYABLE` → báo đỏ + tải lại đơn (vd vừa bị huỷ ở tab khác).
- [x] `/payment/return`: BE kiểm chữ ký; hiện kết quả theo **trạng thái đơn** (IPN quyết định), hỏi lại mỗi 2 giây tối đa 30 giây.
      Thành công / thất bại có lý do theo mã VNPay + "Thanh toán lại (còn m:ss)" / chữ ký sai (cảnh báo vàng) / đã hoàn tiền /
      quá 30 giây chưa có IPN (cảnh báo vàng + "Kiểm tra lại"). Query `vnp_*` được thay bằng `?booking=<id>` (F5 vẫn đúng).
- [x] Đơn PAID: thông báo xanh, hết nút huỷ / thanh toán. Đơn REFUNDED: cảnh báo vàng giải thích.
- [x] Hộp xác nhận huỷ sự kiện (organizer + admin) nói rõ: đơn đã thanh toán được hoàn tiền, đơn đang giữ bị huỷ.
- [x] Chạy thử Chrome headless với BE `develop` (Mốc 4) + IPN **tự ký bằng HMAC-SHA512** như VNPay (không gọi mạng ngoài,
      trang VNPay được thay bằng trang giả qua CDP Fetch): 15/15, sáng + tối + 390px, 0 lỗi console. Có cả IPN tới muộn sau khi hết giữ chỗ.
      Ghi chú: khoảng 3/10 lần chạy đủ bộ có 1 bài trượt vì Chrome headless hiện trang trống sau khi chuyển trang (trang chưa tải cả CSS của app);
      6/6 lần chạy riêng các bài đó đều đạt. Chưa tìm ra nguyên nhân, nghi ở harness.
- [ ] Bạn tự chạy tay 1 lần với VNPay sandbox thật (thẻ test NCB + ngrok cho IPN, BE `task4.md` Phần 4.3).

## F7a – Đặt vé: chọn vé, giữ chỗ, đơn của tôi ✅ (2026-12-09)

Nhánh `feature/f7-booking-hold` (xếp sau `feature/f13-admin`). BE: Mốc 3 (PR #12). Quyết định: D20.

- [x] Trang sự kiện: nút − / + từng hạng vé, trần = min(còn lại, `maxPerOrder`, 10), tổng ≤ 8 vé; tổng số vé + tổng tiền.
      Chưa đăng nhập → "Đăng nhập để đặt vé" (quay lại đúng sự kiện). Không mở bán → nút khoá kèm lý do.
- [x] Giữ chỗ gửi `Idempotency-Key` theo lựa chọn: **đã kiểm** cắt phản hồi lần đầu (lỗi mạng giả lập) rồi bấm lại → BE chỉ có 1 đơn, vé chỉ trừ 1 lần.
- [x] Lỗi: `SOLD_OUT` / `EVENT_NOT_ON_SALE` → thông báo đỏ + tải lại số vé còn (hạng hết hiện "Hết vé");
      `QUANTITY_EXCEEDS_LIMIT` → thông báo đỏ + link "Xem đơn của tôi".
- [x] `/bookings/:id`: đếm ngược (trình đọc màn hình nghe theo phút), vé trong đơn (tên hạng, số lượng × giá chốt), tổng,
      **Huỷ giữ chỗ** (xác nhận, vé trả lại ngay), nút Thanh toán khoá (F7b). Hết giờ → tự đổi "Hết hạn" + link Đặt lại.
      Đơn của người khác → "Không tìm thấy đơn".
- [x] `/bookings` "Đơn của tôi": phân trang trên URL, tên sự kiện, mã đơn ngắn, trạng thái, còn bao lâu, tổng tiền.
      Menu chính cho CUSTOMER, menu tài khoản cho mọi role (BE cho mọi role đặt vé).
- [x] Chạy thử Chrome headless với BE thật (giữ chỗ rút còn 45 giây bằng `APP_BOOKING_HOLDTTL=45s`): 13/13, sáng + tối + 390px, 0 lỗi console.
- [ ] Thiếu từ BE: B10 (tên sự kiện / hạng vé trong đơn), B11 (lọc theo trạng thái), B12 (đọc cấu hình), B13 (trả EXPIRED ngay), B15 (tách mã lỗi giới hạn).

## F13 – ADMIN: trang quản trị đầy đủ ✅ (2026-12-09)

22/22 đạt (Chrome headless + BE `feature/m2-admin-gaps` trên DB test, sáng + tối + 390px, không lỗi console):
- [x] Menu chính chỉ còn một mục **Quản trị**; `AdminLayout` có tab con Tổng quan · Người dùng · Sự kiện · Địa điểm · Thể loại (D18).
- [x] `/admin` Tổng quan (`GET /admin/stats`): 4 ô số liệu + thanh tỉ lệ "người dùng theo vai trò", "sự kiện theo trạng thái"
      (bấm dòng → danh sách đã lọc), vé đã giữ hoặc bán / tổng của sự kiện đang công bố. Số khớp API.
- [x] `/admin/users`: tìm email / họ tên, lọc vai trò + trạng thái, phân trang, tất cả trên URL (`useUrlFilters`).
      Đổi vai trò ngay trên dòng (có STAFF), khoá / mở khoá; đều có hộp xác nhận. Đã kiểm: bị khoá thì đăng nhập API trả 401,
      mở khoá đăng nhập lại được. Dòng ADMIN không có nút. Thay cho form "nhập mã tài khoản" của F5.
- [x] `/admin/events`: mọi sự kiện (cả nháp / đã huỷ), tìm, lọc trạng thái, bấm tên ban tổ chức → `?organizerId=` + chip bỏ lọc.
      `/admin/events/:id`: ban tổ chức, địa điểm, thể loại, hạng vé (thanh đo đã bán), **Buộc huỷ** (trang công khai thành 404).
- [x] `/admin/venues`: thấy cả địa điểm đã ẩn (`/admin/venues`), lọc Tất cả / Đang dùng / Đã ẩn, ẩn / dùng lại, xoá.
      Xoá địa điểm đã có sự kiện → `VENUE_IN_USE` → báo đỏ + nút "Ẩn địa điểm này".
- [x] `/admin/categories`: thêm (mã tự viết hoa, `CATEGORY_CODE_DUPLICATED` → lỗi dưới ô), đổi tên tại chỗ, ẩn / dùng lại
      (đã kiểm `GET /categories` công khai mất / có lại thể loại).
- [x] Sửa lỗi phát hiện khi chạy thử: `toQuery` bỏ qua `false` nên `?enabled=false` không tới BE → thêm `triState()` (D19).

## F12 – STAFF: sự kiện được giao ✅ (2026-12-09)

10/10 đạt (Chrome headless + BE `feature/m2-admin-gaps` trên DB test):
- [x] Menu "Sự kiện được giao" chỉ STAFF thấy; khách hàng vào `/staff/events` → "Không có quyền".
- [x] `/staff/events`: chia "Sắp diễn ra" và "Đã qua hoặc đã huỷ", có nhãn trạng thái; chưa được giao → trạng thái rỗng.
      Sự kiện không được giao không bao giờ hiện.
- [x] `/staff/events/:id`: địa điểm, giờ bắt đầu, hạng vé (giá, đã bán/tổng), cảnh báo vàng "soát vé sẽ có khi đặt vé xong".
      Sự kiện không được giao hoặc mã sai → "Không tìm thấy sự kiện". Màn 390px không tràn ngang.

## F11 – ORGANIZER: lọc, xoá nháp, sửa / xoá hạng vé, phân công nhân viên ✅ (2026-12-09)

19/19 đạt; chạy lại F3 (7/7) và F4 (26/26) không hỏng gì:
- [x] `/organizer/events?q=&status=`: ô tìm theo tên + nút lọc trạng thái, nằm trên URL; không khớp → "Xoá bộ lọc".
- [x] Nháp có "Xoá nháp" (xác nhận, xoá hẳn, về danh sách kèm thông báo xanh); đã công bố thì vẫn là "Huỷ sự kiện". Nút "Xoá nháp" là nút viền (secondary), không dùng ghost: ghost trông như chữ thường, người dùng không nhận ra là nút.
- [x] Hạng vé: "Sửa" (tên, giá, tối đa mỗi đơn; số lượng vẫn đổi riêng), "Xoá" (khoá kèm lý do khi đã có người đặt,
      hoặc là hạng cuối của sự kiện đã công bố). Luật chép từ BE vào `eventRules.ts`.
- [x] Khối "Nhân viên soát vé": tìm STAFF theo tên / email (gõ tới đâu tìm tới đó, chờ 300 ms), thêm / bỏ;
      người trong danh sách vừa mất quyền STAFF → thông báo đỏ dễ hiểu (`INVALID_STAFF`).
- [x] Component dùng chung mới: `SearchBox`, `FilterChips`, `Section` (F13 dùng tiếp).

## F10 – Tài khoản ✅ (2026-12-09)

21/21 đạt (Chrome headless + BE mới + Mailpit thật):
- [x] `/account` (ai đăng nhập cũng vào, menu tài khoản → "Tài khoản"): email, vai trò, ngày tạo, mã tài khoản.
- [x] Sửa họ tên: nút khoá khi chưa đổi; lưu xong tên trên thanh đầu trang đổi theo ngay.
- [x] Đổi mật khẩu: sai mật khẩu hiện tại → lỗi dưới ô; đổi xong **vẫn đăng nhập** (lưu cặp token mới BE trả), F5 vẫn còn phiên.
- [x] `/forgot-password` (link "Quên mật khẩu?" ở trang đăng nhập): email chưa đăng ký cũng hiện cùng câu xanh (không dò được email).
- [x] `/reset-password?token=`: token bị xoá khỏi thanh địa chỉ ngay khi mở (D17); đặt xong → `/login` + thông báo xanh;
      link đã dùng / hết hạn / thiếu token → thông báo đỏ + nút "Gửi link mới".
- Ghi chú: link trong mail dùng `FRONTEND_URL` của BE (mặc định `http://localhost:5173`, khớp `npm run dev`).

## F9 – Đồng bộ API mới của BE ✅ (2026-12-09)

BE nhánh `feature/m2-admin-gaps` (chưa merge lúc làm). Test chạy BE đó trên **database riêng** `ticket_booking_fe_test` (không đụng DB dev). 11/11 đạt:
- [x] `GET /venues` đổi từ mảng sang trang → `catalogApi.listAllVenues` lấy đủ các trang (D15). Trang chủ, lọc thành phố, form sự kiện vẫn đủ.
- [x] Role `STAFF` ("Nhân viên"), field `active` của địa điểm / thể loại. `toQuery` chuyển sang `api/query.ts` dùng chung.
- [x] Sửa sự kiện: địa điểm đã bị ẩn vẫn hiện và giữ được ("– đã ngừng sử dụng"); không chọn được cho sự kiện mới.
      Thể loại đã ẩn → cảnh báo vàng "lưu sẽ bỏ thể loại này" (FE không biết id của nó – B9).
- [x] 401 theo `code` (D16): bị đăng nhập ở máy khác → `/login` + cảnh báo vàng "Phiên đăng nhập đã kết thúc";
      bị khoá → `/login` + thông báo đỏ "Tài khoản của bạn đã bị khoá"; vừa được **nâng quyền** → tự tải lại user, trang mở luôn, không cần đăng xuất.
- [x] Trang "Không có quyền" tự hỏi lại `/users/me` + nút "Kiểm tra lại quyền".

## U2 – Màu thông báo, lỗi kỹ thuật thân thiện ✅ (2026-12-09)

Yêu cầu: thành công xanh lá, thất bại đỏ, cảnh báo vàng; không hiện lỗi kiểu "No static resource api/v1/events. Mã lỗi: HTTP_404". Quyết định: D14.
Kiểm bằng Chrome headless (8/8 đạt), lỗi 404 giả lập đúng body Spring trả khi BE chưa có endpoint:
- [x] Token `success` (+ `-soft`, `-line`) và `warn-line` cho cả 2 theme. Component `Notice` (icon + chữ, `role` alert/status).
- [x] `ErrorBox`: lỗi kỹ thuật → vàng "Chưa thực hiện được lúc này" + nút Thử lại; lỗi nghiệp vụ → đỏ, câu BE. Bỏ dòng "Mã lỗi".
- [x] Thay mọi hộp thông báo tự tô màu: lưu sự kiện / địa điểm / hạng vé (xanh lá), xung đột khi sửa, ô không hợp lệ (đỏ),
      phiên hết hạn và "đăng nhập để tiếp tục" (vàng). Trang Người dùng thêm thông báo thành công khi đổi vai trò.

## F2 – Phân quyền giao diện ✅ (2026-12-08)

Kiểm bằng Chrome headless + BE thật (nhánh BE `develop`), 10/10 đạt:
- [x] Menu theo role (`auth/access.ts` → `NAV_ITEMS`): mọi người (Trang chủ), ORGANIZER (+ Sự kiện của tôi),
      ADMIN (+ Địa điểm, Người dùng). BE không có phân cấp role nên ADMIN **không** thấy menu ORGANIZER. Màn hẹp: menu thành hàng thứ 2.
- [x] `RequireRole`: đang khôi phục phiên → chờ (F5 không bị đá ra); chưa đăng nhập → `/login?next=<trang + query>`;
      sai role → trang "Không có quyền" ngay tại URL đó.
- [x] Đăng nhập / đăng ký xong quay lại đúng `next` (giữ cả `?page=2`). Phiên hết hạn giữa chừng cũng nhớ `next`.
- [x] `safeNext()` chặn open redirect (`next=//evil.example` → về `/`).

## F6 – Sự kiện công khai ✅ (2026-12-08)

Kiểm bằng Chrome headless + BE thật với dữ liệu tạo qua API (5 địa điểm, 8 sự kiện publish + 1 nháp), 19/19 đạt:
- [x] Trang chủ: tấm vé ở banner là **sự kiện gần nhất** (bấm vào xem chi tiết; chưa có sự kiện thì hiện số liệu danh mục),
      6 sự kiện "Sắp diễn ra", ô thể loại bấm để lọc.
- [x] `/events`: tìm theo tên, lọc thể loại (nhiều, HOẶC), thành phố, mức giá, chỉ còn vé; sắp xếp (sắp diễn ra / mới đăng / tên).
      **Mọi bộ lọc nằm trên URL** (D11): F5, Back, gửi link đều giữ kết quả. Phân trang `?page=` (đếm từ 1 trên URL).
      Chỉ hiện sự kiện chưa diễn ra (`from` = lúc mở trang).
- [x] `/events/:id`: thể loại, thời gian (giờ VN), địa điểm, giới thiệu (giữ xuống dòng), hạng vé (giá, thanh còn/tổng, tối đa mỗi đơn),
      trạng thái bán: đang bán / mở bán lúc ... / đã ngừng. Nút "Đặt vé" khoá (chờ F7; F7a đã thay bằng chọn vé + Giữ chỗ).
- [x] Sự kiện nháp, đã huỷ, id sai → trang "Không tìm thấy sự kiện" (không lộ nháp).
- [x] Thẻ sự kiện `EventCard` (cuống vé có ngày), `Pagination` dùng chung cho F3.

## F3 – Danh sách event của ORGANIZER ✅ (2026-12-08)

Kiểm bằng Chrome headless + BE thật (organizer mới, tạo 12 sự kiện qua API), 7/7 đạt:
- [x] `/organizer/events`: bảng tiêu đề, địa điểm, giờ bắt đầu (giờ VN, ghi "Đã diễn ra" nếu đã qua), trạng thái (`StatusBadge`:
      Nháp xám, Đã công bố vàng, Đã huỷ đỏ, luôn có chữ). Màn hẹp: danh sách thẻ thay cho bảng.
- [x] Phân trang `?page=` (đếm từ 1, 10 dòng/trang): bấm trang, F5, nút Trước đều đúng. Trạng thái rỗng có nút "Tạo sự kiện".
- [x] `api/organizer.ts` có đủ endpoint ORGANIZER (dùng cho F4).

## F4 – Tạo / sửa event ✅ (2026-12-08)

Kiểm bằng Chrome headless + BE thật (organizer mới mỗi lần chạy), 26/26 đạt, không lỗi console:
- [x] Form tạo `/organizer/events/new`: thông tin, địa điểm (dropdown từ `/venues`), 1–3 thể loại (chip), 3 mốc giờ VN,
      hạng vé động (thêm/xoá, tối đa 10). Thẻ **xem trước** dùng đúng `EventCard` của trang công khai, cập nhật khi gõ.
- [x] Kiểm trên FE theo `@Valid` của BE + `saleStartsAt < saleEndsAt <= startsAt`, mở bán/bắt đầu ở tương lai, tên hạng vé
      không trùng (không phân biệt hoa thường). Lỗi hiện cạnh từng ô, con trỏ nhảy tới ô lỗi đầu tiên. Lỗi BE `VALIDATION_FAILED` cũng hiện cạnh ô.
- [x] Giờ: ô `datetime-local` hiểu là giờ VN (`lib/datetime.ts`, D12). Đã kiểm: nhập 21:24 giờ VN → BE lưu 14:24Z.
- [x] Trang `/organizer/events/:id`: thông tin, hạng vé (đã bán/tổng + thanh tiến độ), nút Sửa / Công bố / Huỷ / Trang công khai
      ẩn-hiện theo luật BE (`eventRules.ts`). Công bố và Huỷ có hộp xác nhận (`<dialog>`, Esc đóng). Công bố bị khoá thì ghi lý do.
- [x] Sửa `/organizer/events/:id/edit`: điền sẵn dữ liệu, gửi `version`. `CONCURRENT_MODIFICATION` → báo + nút "Tải bản mới nhất".
      Sự kiện không còn sửa được (đã huỷ / đã tới giờ mở bán) → trang giải thích thay vì form.
- [x] Thêm hạng vé (`TICKET_TYPE_NAME_DUPLICATED` → lỗi ở ô tên), đổi số lượng (+/−, gợi ý tổng mới, chặn dưới số đã bán trên FE,
      `QUANTITY_BELOW_SOLD` → báo rõ). Sự kiện của organizer khác → "Không tìm thấy" (BE trả 404).
- [x] `useApi` giữ dữ liệu cũ khi `reload()` (không nháy skeleton, không mất trạng thái đang mở) – D13.

## F5 – Quản trị ✅ (2026-12-08)

Kiểm bằng Chrome headless + BE thật, 20/20 đạt. POST/PUT `/admin/venues` được **giả lập** trong test (CDP `Fetch`)
vì BE không có API xoá địa điểm: tạo thật sẽ để rác vĩnh viễn trong DB dev và hiện lên trang chủ.
- [x] `/admin/venues`: danh sách + lọc tại chỗ (tên, thành phố, địa chỉ), form thêm/sửa bên cạnh (màn hẹp: bên dưới).
      Kiểm theo `VenueRequest.java`; sức chứa để trống → gửi `null`. Lưu xong form trở về "Thêm" và danh sách tải lại.
- [x] `/admin/users`: đổi vai trò theo **mã tài khoản** (chưa có API tìm user – B3). *(F13 thay bằng danh sách tìm được.)* Chỉ cho chọn Khách hàng / Nhà tổ chức.
      Mã sai dạng → báo ngay; 404 → "Không có tài khoản nào với mã này"; `ROLE_NOT_ASSIGNABLE` (đổi role ADMIN) → báo rõ.
      Danh sách "Vừa đổi trong phiên này". Đã kiểm: user được nâng quyền đăng nhập lại thì thấy "Sự kiện của tôi".
- [x] Menu tài khoản hiện **Mã tài khoản** + nút sao chép, để người dùng gửi mã cho admin.
- [x] Bỏ `ComingSoon` (không còn trang nào dùng).

---

## Cần BE (phát hiện khi làm FE)

| # | Việc | Vì sao FE cần | Trạng thái |
|---|---|---|---|
| B1 | `GlobalExceptionHandler.java` dòng 37: `AccessDeniedExceptionxong ro.class` gõ nhầm → BE không compile | Không chạy được BE | ✅ đã sửa (2026-12-07) |
| B2 | `UserResponse.createAt` → `createdAt` | Tên field sai chính tả lộ ra API | ⬜ |
| B3 | `GET /admin/users?q=` (tìm user theo email, phân trang) | F5 đổi role mà không phải biết id | ✅ BE `feature/m2-admin-gaps` (F13 dùng) |
| B4 | API công khai liệt kê / tìm event (Task 2.3) | F6 | ✅ BE PR #7 |
| B5 | Refresh token qua cookie `HttpOnly` thay vì body JSON (Mốc 7) | JS không đọc được refresh token → XSS không lấy được phiên 7 ngày (xem D5) | ⬜ |
| B6 | JWT hết hạn/sai → 401 **body rỗng** (chỉ header `WWW-Authenticate`). Nên thêm `AuthenticationEntryPoint` trả ProblemDetail có `code` (vd `TOKEN_EXPIRED`) | Mọi lỗi cùng một định dạng; FE hiện tại đành nhận diện bằng status 401 | ✅ BE `feature/m2-admin-gaps` (F9 dùng) |
| B7 | `SecurityConfig`: dòng `GET /api/v1/events/**` bị khai báo 2 lần (dòng cũ chưa xoá khi thêm venues/categories) | Dọn code, không ảnh hưởng chạy | ⬜ |
| B8 | API xoá hoặc ẩn địa điểm (`DELETE /admin/venues/{id}` hoặc cờ `active`) | Nhập sai địa điểm thì không gỡ được; test phải giả lập việc tạo địa điểm | ✅ BE `feature/m2-admin-gaps` (F13 dùng) |
| B9 | `EventResponse.categories` chỉ có **mã**. Nên trả `{ id, code, name }` | Sửa sự kiện có thể loại đã ẩn: FE không biết id để giữ lại (bị bỏ khi lưu) và chỉ hiện được mã, không có tên | ⬜ |
| B10 | `BookingSummary` / `BookingResponse` chỉ có `eventId`, `items[].ticketTypeId`. Nên thêm `event { id, title, startsAt, venueName, status }` và `items[].ticketTypeName` | F7a phải gọi thêm `GET /events/{id}` cho mỗi sự kiện để lấy tên. Sự kiện đã huỷ → API công khai 404 → đơn chỉ hiện "Sự kiện không còn hiển thị", mất tên hạng vé | ⬜ |
| B11 | `GET /bookings/me?status=HELD,PAID` (lọc theo trạng thái) | Tách "Đang giữ chỗ" / "Đã mua" / "Đã kết thúc"; hiện chỉ xem được tất cả, mới nhất trước | ⬜ |
| B12 | Đọc cấu hình đặt vé: `holdTtl`, `maxTicketsPerUser`, và **số vé tôi còn được giữ** cho một sự kiện (vd `GET /events/{id}/my-allowance` hoặc field trong chi tiết sự kiện khi đã đăng nhập) | FE đang ghi cứng "10 phút" / "8 vé" (đổi `application.yml` là FE nói sai). Không biết người dùng đã giữ bao nhiêu nên không chặn trước được, phải chờ BE báo `QUANTITY_EXCEEDS_LIMIT` | ⬜ |
| B13 | Trả `EXPIRED` ngay khi đọc đơn `HELD` đã quá `holdExpiresAt` (tính trong mapper/service, không chờ job 15 giây) | Mọi client thấy cùng một trạng thái; FE đang tự suy ra từ giờ máy khách (D20) | ⬜ |
| B14 | Chính sách huỷ đơn **đã thanh toán**: khách hiện không tự huỷ / xin hoàn được (chỉ hoàn khi sự kiện bị huỷ, Task 4.4). Nếu muốn cho phép: `POST /bookings/{id}/refund-request` + hạn chót + phí | Quyết định nghiệp vụ cho Mốc 4, ảnh hưởng F7b | ⬜ cần quyết định |
| B15 | Tách `QUANTITY_EXCEEDS_LIMIT` thành 2 mã: vượt `maxPerOrder` và vượt giới hạn vé / người / sự kiện (vd `USER_TICKET_LIMIT_EXCEEDED`) | FE rẽ nhánh theo `code` (quy ước), một mã cho 2 nghĩa thì không hiện đúng hướng dẫn được | ⬜ |
| B17 | `BookingResponse` thêm `paidAt` và lý do hoàn tiền (`refundReason`: `EVENT_CANCELLED`, `SOLD_OUT_AFTER_EXPIRY`...). BE đã có lý do trong sự kiện `BookingRefunded` nhưng không trả ra API | Đơn REFUNDED chỉ giải thích chung chung "do sự kiện bị huỷ hoặc vé đã hết" | ⬜ |
| B18 | `GET /payments/vnpay/return` trả thêm `bookingId` (UUID) thay vì chỉ `bookingRef` (hex 32 ký tự) | FE phải tự đổi ngược định dạng `TxnRef` (`refToBookingId`): BE đổi cách sinh mã là FE gãy | ⬜ |
| B19 | `GET /bookings/{id}/tickets` (vé của một đơn) | Trang đơn phải tải MỌI vé của tôi rồi lọc theo `bookingId` | ⬜ |
| B20 | Lỗi `ALREADY_CHECKED_IN` trả `checkedInAt` thành field riêng trong ProblemDetail (hiện chỉ nằm trong câu `detail`, dạng ISO thô) | Màn soát vé chỉ nói "đã dùng"; giờ vào cổng chỉ biết nếu chính máy đó soát | ⬜ |
| B21 | Thống kê soát vé theo sự kiện (`GET /organizer/events/{id}/checkin-stats`: đã vào / tổng vé, theo hạng) | Nhật ký soát vé chỉ tính trên một máy, mất khi tải lại | ⬜ |
| B16 | ORGANIZER xem đơn của sự kiện mình (`GET /organizer/events/{id}/bookings`, phân trang, lọc trạng thái) | Ban tổ chức chỉ thấy con số "đã bán", không biết ai giữ / mua; cần cho F8 (soát vé) và đối soát | ⬜ để sau |
