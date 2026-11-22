import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import appRouter from './routes/appRouter.js'
import ErrorHandler from './middlewares/errorHandler.js'

const app = express()

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}))

app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Matikan ETag generation di Express
app.disable('etag');

// Tambahkan middleware No-Cache untuk REST API
app.use((_, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  });
  next();
});

app.use('/api/v1', appRouter)
app.use(ErrorHandler)

export default app