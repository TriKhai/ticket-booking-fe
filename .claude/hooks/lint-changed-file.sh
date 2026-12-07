#!/usr/bin/env bash
# Hook PostToolUse: chạy NGAY sau mỗi lần Claude sửa/tạo file (Edit, Write).
# Nếu là file .ts/.tsx thì chạy oxlint trên đúng file đó.
# Có lỗi hoặc cảnh báo → exit 2: Claude Code gửi stderr lại cho Claude, Claude thấy lỗi và tự sửa tiếp.
# Không có gì → exit 0, im lặng.
set -uo pipefail

# Claude Code truyền thông tin lần gọi tool qua stdin dạng JSON: {"tool_input":{"file_path":"..."}, ...}
file=$(node -e '
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    try { process.stdout.write(JSON.parse(s).tool_input?.file_path ?? "") } catch { }
  })
')

[[ "$file" =~ \.(ts|tsx)$ ]] || exit 0
[[ -f "$file" ]] || exit 0

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
if ! output=$("$root/node_modules/.bin/oxlint" --deny-warnings "$file" 2>&1); then
  echo "oxlint báo lỗi trong $file, hãy sửa:" >&2
  echo "$output" >&2
  exit 2
fi
exit 0
