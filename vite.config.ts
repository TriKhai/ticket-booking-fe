import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Dev: mọi request /api/** được Vite chuyển tiếp sang Spring Boot.
    // Trình duyệt chỉ thấy 1 origin (localhost:5173) nên KHÔNG cần cấu hình CORS ở BE.
    // Đổi BE khi cần (vd chạy bản BE thứ hai để thử): BE_URL=http://localhost:8081 npm run dev
    proxy: {
      '/api': process.env.BE_URL ?? 'http://localhost:8080',
    },
  },
})
