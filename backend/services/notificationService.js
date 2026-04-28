const nodemailer = require('nodemailer')
const logger = require('../utils/logger')

let transporter

const getTransporter = async () => {
  if (transporter) {
    return transporter
  }

  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          }
        : undefined,
    })

    return transporter
  }

  const testAccount = await nodemailer.createTestAccount()
  transporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  })

  return transporter
}

const sendAssignmentEmail = async ({ ticket, staff }) => {
  try {
    const activeTransporter = await getTransporter()
    const info = await activeTransporter.sendMail({
      from: process.env.EMAIL_FROM || 'helpdesk@nexusdesk.local',
      to: staff.email,
      subject: `New ticket assigned: ${ticket.title}`,
      text: `New ticket assigned: ${ticket.title}\nPriority: ${ticket.priority}\nCategory: ${ticket.category}`,
    })

    logger.info('ticket_assignment_email_sent', {
      ticketId: ticket._id,
      staffId: staff._id,
      previewUrl: nodemailer.getTestMessageUrl(info) || null,
    })
  } catch (error) {
    logger.warn('ticket_assignment_email_failed', {
      ticketId: ticket._id,
      staffId: staff._id,
      error: error.message,
    })
  }
}

module.exports = {
  sendAssignmentEmail,
}
