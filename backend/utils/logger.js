const colors = require('colors')

const format = (level, message, meta = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  }

  return JSON.stringify(entry)
}

const logger = {
  info: (message, meta) => console.log(format('info', message, meta).green),
  warn: (message, meta) => console.warn(format('warn', message, meta).yellow),
  error: (message, meta) => console.error(format('error', message, meta).red),
}

module.exports = logger
