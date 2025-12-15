import cors from 'cors'
import dotenv from 'dotenv'
import express, { Application, Request, Response } from 'express'

dotenv.config()

import { config } from './config'
import exportRoute from './routes/exportRoute'

const app: Application = express()

// 미들웨어
app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// 정적 파일 제공 (HTML 화면)
app.use(express.static('public'))

app.use('/api/export', exportRoute)

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 루트 엔드포인트
app.get('/', (req: Request, res: Response) => {
  res.sendFile('index.html', { root: 'public' })
})

// 404 핸들러
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: '404: 요청한 엔드포인트를 찾을 수 없습니다' })
})

// 에러 핸들러
app.use((err: Error, req: Request, res: Response, next: Function) => {
  console.error('서버 오류:', err)
  res.status(500).json({ error: '500: 서버 내부 오류가 발생했습니다' })
})

// 서버 시작
const PORT = config.port
app.listen(PORT, () => {
  console.log(`SERVER RUNNING: http://localhost:${PORT}`)
  console.log(`헬스 체크: http://localhost:${PORT}/health`)
})

export default app
