import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8080'
  // 后端可能部署在 /backend_war_exploded 之类的上下文下：此时 Tomcat 下发的
  // JSESSIONID 会带 Path=/backend_war_exploded，浏览器在 5173 上请求 /api/**
  // 时不会携带该 Cookie，导致「登录成功但下一次请求又 401」。
  // 开发代理统一把 Cookie 的 Path 归一化为 /，与前端同源路径保持一致。
  const contextPath = new URL(proxyTarget).pathname.replace(/\/$/, '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          ...(contextPath ? { cookiePathRewrite: { [contextPath]: '/' } } : {}),
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
