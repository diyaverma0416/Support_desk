const mongoose = require('mongoose')

const connectDB = async () => {
  const mongoUri =
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/supportdesk'

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to your root .env file.')
  }

  try {
    const conn = await mongoose.connect(mongoUri)
    console.log(`MongoDB Connected: ${conn.connection.host}`.cyan.underline)
  } catch (error) {
    throw error
  }
}

module.exports = connectDB
