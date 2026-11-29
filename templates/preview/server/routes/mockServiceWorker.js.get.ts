// 提供 MSW Service Worker 脚本（比 public 目录更可靠，避免层覆盖问题）
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const workerPath = resolve(process.cwd(), 'node_modules/msw/lib/mockServiceWorker.js')

export default defineEventHandler((event) => {
  setHeaders(event, {
    'Content-Type': 'application/javascript; charset=utf-8',
    'Service-Worker-Allowed': '/',
    'Cache-Control': 'no-cache',
  })
  return readFileSync(workerPath, 'utf-8')
})
