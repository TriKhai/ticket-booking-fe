# Ticket Booking – Frontend

Giao diện web (React) cho hệ thống đặt vé sự kiện. Backend Spring Boot: repo `ticket-booking`.

## Chức năng hiện có (theo vai trò)

> Cập nhật 2026-12-09, sau F13. Quyền thật do BE kiểm. FE chỉ ẩn/hiện menu và chặn trang để dễ dùng.

| Vai trò | Ai | Làm được gì (tóm tắt) |
|---|---|---|
| **Khách** (chưa đăng nhập) | Mọi người | Xem, tìm và lọc sự kiện; xem chi tiết; đăng ký, đăng nhập, quên mật khẩu |
| **Khách hàng** (`CUSTOMER`) | Tài khoản mới đăng ký | Mọi thứ của Khách + trang tài khoản (sửa tên, đổi mật khẩu) |
| **Nhà tổ chức** (`ORGANIZER`) | Do Admin cấp | Mọi thứ của Khách hàng + tạo và quản lý sự kiện của mình, phân công nhân viên |
| **Nhân viên** (`STAFF`) | Do Admin cấp | Mọi thứ của Khách hàng + soát vé các sự kiện được phân công |
| **Quản trị viên** (`ADMIN`) | Tạo sẵn trong DB | Mọi thứ của Khách hàng + tổng quan, người dùng, mọi sự kiện, địa điểm, thể loại |

### Khách (chưa đăng nhập)

- **Trang chủ** `/`:
  - Tấm vé nổi bật là sự kiện gần nhất.
  - 6 sự kiện sắp diễn ra.
  - Thể loại: bấm vào một thể loại là mở danh sách đã lọc sẵn.
  - Danh sách địa điểm kèm sức chứa.
- **Danh sách sự kiện** `/events`:
  - Chỉ hiện sự kiện đã công bố và chưa diễn ra.
  - Tìm theo tên.
  - Lọc theo thể loại (chọn nhiều), thành phố, giá tối đa (200k / 500k / 1tr / 2tr) và "chỉ còn vé".
  - Sắp xếp: sắp diễn ra, mới đăng, tên A→Z.
  - Phân trang 12 sự kiện mỗi trang.
  - Bộ lọc nằm trên URL: F5, nút Back hay gửi link đều giữ nguyên kết quả.
- **Chi tiết sự kiện** `/events/:id`:
  - Thông tin, địa điểm, thể loại, giới thiệu.
  - Bảng hạng vé: giá và số vé còn, hoặc "Hết vé".
  - Trạng thái bán: sắp mở bán (kèm giờ mở), đang bán, đã đóng.
  - Sự kiện nháp, đã huỷ hoặc không tồn tại thì báo "Không tìm thấy".
- **Đăng ký** `/register`, **Đăng nhập** `/login`:
  - Kiểm tra từng ô theo đúng luật của BE.
  - Có nút hiện/ẩn mật khẩu.
  - Đăng nhập xong quay về trang đang xem (`?next=`, đã chặn chuyển hướng ra trang ngoài).
- **Quên mật khẩu** `/forgot-password` → mail có link `/reset-password?token=...`:
  - Email chưa đăng ký cũng nhận cùng câu trả lời (không dò được email nào có tài khoản).
  - Token bị xoá khỏi thanh địa chỉ ngay khi mở trang. Link hết hạn / đã dùng → báo đỏ + nút gửi link mới.
- **Giao diện:** sáng / tối (nhớ lựa chọn), dùng được trên điện thoại, có trang 404.
  Thông báo theo màu: thành công xanh lá, thất bại đỏ, cảnh báo vàng; lỗi kỹ thuật của máy chủ không bao giờ lộ ra.

### Mọi người đã đăng nhập (dùng chung cho các vai trò)

- **Menu tài khoản:** họ tên, email, nhãn vai trò, **mã tài khoản** (nút sao chép), "Tài khoản", đăng xuất.
- **Tài khoản** `/account`: sửa họ tên, đổi mật khẩu (đổi xong vẫn đăng nhập trên máy này, máy khác bị đăng xuất).
- **Giữ phiên đăng nhập:**
  - Access token hết hạn thì tự làm mới. Nhiều request cùng hết hạn chỉ làm mới **một lần**, kể cả khi mở nhiều tab.
  - F5 trang vẫn còn đăng nhập.
  - Mỗi tài khoản một phiên: đăng nhập ở máy khác → máy này về trang đăng nhập với cảnh báo vàng.
    Bị Admin khoá → về trang đăng nhập với thông báo đỏ. Vừa được nâng quyền → tự nhận quyền mới, không cần đăng nhập lại.
- **Menu theo vai trò.** Vào trang không đúng quyền thì thấy "Bạn không có quyền vào trang này", kèm nút kiểm tra lại quyền.

### Khách hàng (`CUSTOMER`)

- **Đặt vé (giữ chỗ)** trên trang sự kiện: chọn số vé từng hạng bằng nút − / +, xem tổng tiền, bấm **Giữ chỗ**.
  Vé được giữ 10 phút; mỗi người tối đa 8 vé cho một sự kiện. Mạng chập chờn bấm lại cũng không bị giữ trùng 2 đơn.
  Hết vé giữa chừng → báo đỏ và số vé còn lại tự cập nhật.
- **Đơn của tôi** `/bookings` (menu chính; vai trò khác mở từ menu tài khoản): mọi đơn, mới nhất trước, đơn đang giữ có đồng hồ còn lại.
  Trang đơn `/bookings/:id`: đếm ngược, vé trong đơn, tổng tiền, **Huỷ giữ chỗ** (vé trả lại ngay). Hết giờ tự chuyển "Hết hạn".
- **Thanh toán VNPay:** nút "Thanh toán" trên đơn đang giữ chuyển sang VNPay. Quay về trang `/payment/return`: thành công / thất bại có lý do
  (thanh toán lại được khi còn giữ chỗ) / đang chờ VNPay xác nhận (trang tự cập nhật). Đơn đã thanh toán khách không tự huỷ được;
  sự kiện bị huỷ thì đơn tự chuyển "Đã hoàn tiền".
- **Vé của tôi** `/tickets`: vé điện tử gom theo sự kiện, bấm **Mã QR** để đưa nhân viên quét (kèm mã chữ để nhập tay).
  Vé đã vào cổng hiện giờ vào; sự kiện bị huỷ thì vé thành "Đã huỷ". Trang đơn đã thanh toán cũng có danh sách vé của đơn.

### Nhà tổ chức (`ORGANIZER`)

- **Sự kiện của tôi** `/organizer/events`:
  - Hiện dạng bảng trên máy tính, dạng thẻ trên điện thoại.
  - Tìm theo tên, lọc trạng thái (Nháp / Đã công bố / Đã huỷ), nằm trên URL. Dấu "Đã diễn ra".
  - Phân trang 10 dòng.
- **Tạo sự kiện** `/organizer/events/new`:
  - Nhập tên, giới thiệu, địa điểm, 1–3 thể loại.
  - Ba mốc giờ theo giờ Việt Nam: mở bán, đóng bán, bắt đầu.
  - Tối đa 10 hạng vé (tên, giá, số lượng, tối đa mỗi đơn).
  - **Thẻ xem trước** cập nhật theo từng chữ đang gõ, giống hệt thẻ khách sẽ thấy.
  - Sự kiện mới tạo ở trạng thái Nháp.
- **Quản lý một sự kiện** `/organizer/events/:id`:
  - **Công bố** khi là nháp, có ít nhất 1 hạng vé và giờ mở bán còn ở tương lai. Không công bố được thì ghi rõ lý do.
  - **Xoá nháp** (xoá hẳn) khi còn là nháp; **Huỷ sự kiện** khi đã công bố. Cả hai có hộp xác nhận.
  - **Hạng vé:** thêm, sửa (tên, giá, tối đa mỗi đơn), xoá (khoá kèm lý do khi đã có người đặt), đổi số lượng (+ / −, không thấp hơn số đã bán).
  - **Nhân viên soát vé:** tìm Nhân viên theo tên / email, thêm / bỏ khỏi sự kiện.
  - Có link mở trang công khai.
- **Sửa sự kiện** `/organizer/events/:id/edit`:
  - Sửa được khi còn là nháp, hoặc đã công bố nhưng chưa tới giờ mở bán.
  - Nếu người khác (hoặc tab khác) vừa sửa trước, trang báo xung đột và cho tải bản mới nhất, thay vì ghi đè.
- Chỉ thấy sự kiện của chính mình: mở sự kiện của organizer khác thì báo "Không tìm thấy".

### Nhân viên (`STAFF`)

- **Sự kiện được giao** `/staff/events`: chia "Sắp diễn ra" và "Đã qua hoặc đã huỷ".
- **Chi tiết** `/staff/events/:id`: địa điểm, giờ, hạng vé, nút **Mở màn hình soát vé**.
- **Soát vé** `/checkin/:eventId` (Nhà tổ chức cũng vào được từ trang sự kiện của mình):
  - Quét bằng camera điện thoại (Chrome / Edge Android, Safari iOS 17+, trang mở bằng https), hoặc máy quét cầm tay / nhập mã.
  - Kết quả hiện to: **Mời vào** (xanh) hoặc **Không cho vào** (đỏ) kèm lý do: vé đã dùng, vé của sự kiện khác, vé giả / bị sửa, vé đã huỷ. Có tiếng bíp.
  - Nhật ký các lượt quét và số người đã cho vào (tính trên máy đó).

### Quản trị viên (`ADMIN`)

Menu chính có một mục **Quản trị**; bên trong là các tab:

- **Tổng quan** `/admin`: số người dùng, sự kiện đang công bố, vé đã giữ hoặc bán, tài khoản bị khoá;
  người dùng theo vai trò và sự kiện theo trạng thái (bấm một dòng → danh sách đã lọc).
- **Người dùng** `/admin/users`:
  - Tìm theo email / họ tên, lọc vai trò và trạng thái, phân trang (bộ lọc nằm trên URL).
  - Đổi vai trò (Khách hàng / Nhà tổ chức / Nhân viên) ngay trên dòng, có hộp xác nhận.
  - Khoá / mở khoá: bị khoá là đăng xuất ngay trên mọi máy.
  - Không cấp được ADMIN, không đổi hay khoá được tài khoản ADMIN.
- **Sự kiện** `/admin/events`: mọi sự kiện của mọi ban tổ chức (cả nháp, đã huỷ); tìm, lọc trạng thái,
  bấm tên ban tổ chức để chỉ xem sự kiện của người đó. Trang chi tiết có **Buộc huỷ** cho sự kiện vi phạm.
- **Địa điểm** `/admin/venues`: thêm, sửa, **ẩn / dùng lại**, xoá địa điểm nhập nhầm (đã có sự kiện thì chỉ ẩn được). Lọc Tất cả / Đang dùng / Đã ẩn.
- **Thể loại** `/admin/categories`: thêm (mã in hoa cố định + tên), đổi tên, ẩn / dùng lại.
- Admin **không** vào được trang của Nhà tổ chức: BE không cho ADMIN quyền của ORGANIZER.

Danh sách đầy đủ kèm tiêu chí chấp nhận: [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Chạy

Cần: Node 22 (`nvm use`), Docker (cho BE).

```bash
# Terminal 1: BE (Postgres, Redis, Mailpit + Spring Boot ở :8080)
cd ../ticket-booking && ./run.sh

# Terminal 2: FE (:5173, proxy /api → :8080)
nvm use
npm install
npm run dev
```

Mở http://localhost:5173. Trang chủ hiện danh sách thể loại tức là FE ↔ BE đã thông.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server |
| `npm run check` | Typecheck + lint + build (chạy trước mỗi commit) |

## Công nghệ

Vite · React 19 · TypeScript · React Router · Tailwind CSS · oxlint. Gọi API bằng `fetch` qua một lớp `src/api/` duy nhất.
Lý do chọn từng thứ: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Cách dự án được phát triển (AI-assisted, có quy trình)

Dự án làm cùng Claude Code theo quy trình cố định, không "prompt đâu code đó":

| File | Vai trò |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Bối cảnh + luật cho AI: lệnh, cấu trúc, quy ước code, sự thật về BE, quy trình bắt buộc |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Việc cần làm, mỗi mục có **tiêu chí chấp nhận** đo được; mục "Cần BE" ghi lỗi/thiếu sót phát hiện ở BE |
| [`docs/API.md`](docs/API.md) | Hợp đồng API với BE (đối chiếu từ code BE thật) |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Quyết định kỹ thuật và đánh đổi (ADR rút gọn) |
| `.claude/settings.json` | Quyền: được chạy kiểm tra, **cấm sửa repo BE**, hỏi trước khi cài thư viện / commit / push. Hook tự chạy lint sau mỗi lần AI sửa file |
| `.claude/commands/feature.md` | `/feature F1`: kế hoạch → chờ duyệt → code → `npm run check` → cập nhật docs → báo cáo |
| `.claude/commands/sync-api.md` | `/sync-api`: dò chỗ lệch giữa type của FE và DTO của BE |

Mỗi mục roadmap là một nhánh `feature/*` → PR vào `develop` → PR vào `main` khi xong một mốc (giống repo BE). Code do AI viết được người review, chạy thử và chịu trách nhiệm trước khi merge.
