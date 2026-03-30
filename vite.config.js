import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// 固定本地开发端口为 5174，HBuilderX 和 CLI 启动都会读取此配置
export default defineConfig({
	plugins: [uni()],
	server: {
		host: true, // 允许局域网访问
		port: 5174,
		open: true // 启动时自动打开浏览器（H5）
	}
})

