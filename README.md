# Ticket Booking – Frontend

Giao diện web (React) cho hệ thống đặt vé sự kiện. Backend Spring Boot: repo `ticket-booking`.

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

Mỗi mục roadmap là một nhánh `feature/*`, merge vào `main` bằng `--no-ff` để lịch sử giữ rõ từng tính năng. Code do AI viết được người review, chạy thử và chịu trách nhiệm trước khi merge.
