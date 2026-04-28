const cron = require('node-cron')
const Ticket = require('../models/ticketModel')
const logger = require('../utils/logger')
const { isNearingSlaBreach } = require('../services/slaService')

const checkSlaBreaches = async () => {
  const now = new Date()

  const tickets = await Ticket.find({
    status: { $in: ['open', 'in-progress'] },
    slaDueAt: { $exists: true },
  })

  for (const ticket of tickets) {
    const shouldEscalate = ticket.slaDueAt <= now
    const riskFlag = isNearingSlaBreach(ticket, now)

    if (!shouldEscalate && ticket.riskFlag === riskFlag) {
      continue
    }

    if (shouldEscalate) {
      ticket.status = 'escalated'
      ticket.escalatedAt = now
      ticket.riskFlag = true
      ticket.history.push({
        action: 'SLA_ESCALATED',
        message: 'Ticket automatically escalated because SLA was exceeded.',
        performedAt: now,
      })
      logger.warn('ticket_sla_escalated', { ticketId: ticket._id })
    } else {
      ticket.riskFlag = riskFlag
    }

    await ticket.save()
  }
}

const startSlaCron = () => {
  cron.schedule('*/5 * * * *', async () => {
    try {
      await checkSlaBreaches()
    } catch (error) {
      logger.error('sla_cron_failed', { error: error.message })
    }
  })
}

module.exports = {
  checkSlaBreaches,
  startSlaCron,
}
