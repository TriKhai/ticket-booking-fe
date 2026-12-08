# Ticket Booking – Frontend

Giao diện web (React) cho hệ thống đặt vé sự kiện. Backend Spring Boot: repo `ticket-booking`.

## Chức năng hiện có (theo vai trò)

> Cập nhật 2026-12-08, sau F5. Quyền thật do BE kiểm. FE chỉ ẩn/hiện menu và chặn trang để dễ dùng.

| Vai trò | Ai | Làm được gì (tóm tắt) |
|---|---|---|
| **Khách** (chưa đăng nhập) | Mọi người | Xem, tìm và lọc sự kiện; xem chi tiết; đăng ký, đăng nhập |
| **Khách hàng** (`CUSTOMER`) | Tài khoản mới đăng ký | Mọi thứ của Khách + quản lý phiên đăng nhập, xem thông tin tài khoản |
| **Nhà tổ chức** (`ORGANIZER`) | Do Admin cấp | Mọi thứ của Khách hàng + tạo và quản lý sự kiện của mình |
| **Quản trị viên** (`ADMIN`) | Tạo sẵn trong DB | Mọi thứ của Khách hàng + quản lý địa điểm, đổi vai trò người dùng |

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
- **Giao diện:** sáng / tối (nhớ lựa chọn), dùng được trên điện thoại, có trang 404.

### Mọi người đã đăng nhập (dùng chung cho các vai trò)

- **Menu tài khoản:**
  - Họ tên, email, nhãn vai trò.
  - **Mã tài khoản** kèm nút sao chép, để gửi cho Admin khi cần cấp quyền.
  - Đăng xuất (thu hồi refresh token ở BE).
- **Giữ phiên đăng nhập:**
  - Access token hết hạn thì tự làm mới. Nhiều request cùng hết hạn chỉ làm mới **một lần**, kể cả khi mở nhiều tab.
  - F5 trang vẫn còn đăng nhập.
  - Phiên hết hẳn thì đưa về đăng nhập, xong quay lại đúng trang.
- **Menu theo vai trò.** Vào trang không đúng quyền thì thấy "Bạn không có quyền vào trang này", kèm gợi ý đăng nhập lại nếu vừa được cấp quyền.

### Khách hàng (`CUSTOMER`)

- Hiện có các chức năng của Khách cùng phần dùng chung ở trên.
- **Đặt vé chưa có:** nút "Đặt vé" đang khoá, chờ BE làm phần đơn hàng và thanh toán.

### Nhà tổ chức (`ORGANIZER`)

- **Sự kiện của tôi** `/organizer/events`:
  - Hiện dạng bảng trên máy tính, dạng thẻ trên điện thoại.
  - Mỗi dòng có trạng thái (Nháp / Đã công bố / Đã huỷ) và dấu "Đã diễn ra".
  - Phân trang 10 dòng.
- **Tạo sự kiện** `/organizer/events/new`:
  - Nhập tên, giới thiệu, địa điểm, 1–3 thể loại.
  - Ba mốc giờ theo giờ Việt Nam: mở bán, đóng bán, bắt đầu.
  - Tối đa 10 hạng vé (tên, giá, số lượng, tối đa mỗi đơn).
  - **Thẻ xem trước** cập nhật theo từng chữ đang gõ, giống hệt thẻ khách sẽ thấy.
  - Sự kiện mới tạo ở trạng thái Nháp.
- **Quản lý một sự kiện** `/organizer/events/:id`:
  - **Công bố** khi là nháp, có ít nhất 1 hạng vé và giờ mở bán còn ở tương lai. Không công bố được thì ghi rõ lý do.
  - **Huỷ sự kiện** bất kỳ lúc nào, có hộp xác nhận. Huỷ rồi thì không khôi phục được.
  - **Thêm hạng vé**: khi còn sửa được, không trùng tên.
  - **Đổi số lượng vé** (+ hoặc −): không được thấp hơn số vé đã bán.
  - Xem số vé đã bán / tổng của từng hạng.
  - Có link mở trang công khai.
- **Sửa sự kiện** `/organizer/events/:id/edit`:
  - Sửa được khi còn là nháp, hoặc đã công bố nhưng chưa tới giờ mở bán.
  - Nếu người khác (hoặc tab khác) vừa sửa trước, trang báo xung đột và cho tải bản mới nhất, thay vì ghi đè.
- Chỉ thấy sự kiện của chính mình: mở sự kiện của organizer khác thì báo "Không tìm thấy".

### Quản trị viên (`ADMIN`)

- **Địa điểm** `/admin/venues`:
  - Danh sách, lọc ngay tại chỗ theo tên / thành phố / địa chỉ.
  - Thêm và sửa: tên, địa chỉ, thành phố, sức chứa (không bắt buộc).
- **Người dùng** `/admin/users`:
  - Đổi vai trò Khách hàng ⇄ Nhà tổ chức theo mã tài khoản.
  - Không cấp được ADMIN, không đổi được vai trò của ADMIN.
  - Có danh sách "vừa đổi trong phiên này".
  - Người được đổi phải đăng nhập lại thì quyền mới có hiệu lực.
- Admin **không** vào được trang của Nhà tổ chức: BE không cho ADMIN quyền của ORGANIZER.

### Chưa có (đang chờ BE)

| Chức năng | Chờ gì |
|---|---|
| Đặt vé, thanh toán, vé của tôi (Khách hàng) | BE phần đơn hàng và thanh toán |
| Tìm người dùng theo email | BE `GET /admin/users?q=` (B3). Hiện Admin phải nhập mã tài khoản |
| Xoá hoặc ẩn địa điểm | BE chưa có API (B8) |
| Vai trò **Nhân viên** (`STAFF`): organizer phân công nhân viên cho sự kiện, nhân viên xem sự kiện được giao | BE đang làm (Task 2.5, chưa merge) |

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
