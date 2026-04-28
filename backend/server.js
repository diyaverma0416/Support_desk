const path = require('path')
const express = require('express')
require('colors')
require('dotenv').config()
const { errorHandler, notFound } = require('./middleware/errorMiddleware')
const connectDB = require('./config/db')
const { startSlaCron } = require('./jobs/slaCron')
const { getMetrics } = require('./controllers/analyticsController')
const { bootstrapSystem } = require('./services/bootstrapService')

const PORT = process.env.PORT || 5000

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: false }))

// API Routes
app.use('/api/users', require('./routes/userRoutes'))
app.use('/api/tickets', require('./routes/ticketRoutes'))
app.use('/api/assets', require('./routes/assetRoutes'))
app.use('/api/analytics', require('./routes/analyticsRoutes'))
app.get('/api/health', (_, res) => {
  res.status(200).json({ status: 'ok', service: 'support-desk-api' })
})
app.get('/metrics', getMetrics)

// Serve Frontend build when present (optional for Docker dev)
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')))
  app.get('*', (_, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build/index.html'))
  })
} else {
  app.get('/', (_, res) => {
    res.status(200).json({ message: 'Welcome to the Support Desk API' })
  })
}

app.use(notFound)
app.use(errorHandler)

const startServer = async () => {
  try {
    await connectDB()
    await bootstrapSystem()
    startSlaCron()
    app.listen(PORT, () => console.log(`Server started on port ${PORT}`.yellow))
  } catch (error) {
    console.log(`Error: ${error.message}`.red.underline.bold)
    process.exit(1)
  }
}

startServer()
