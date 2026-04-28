const { SLA_HOURS } = require('../constants/itsm')

const calculateSlaDueAt = (priority, fromDate = new Date()) => {
  const hours = SLA_HOURS[priority] || SLA_HOURS.low
  return new Date(fromDate.getTime() + hours * 60 * 60 * 1000)
}

const isNearingSlaBreach = (ticket, now = new Date()) => {
  if (!ticket.slaDueAt || ['resolved', 'closed', 'escalated'].includes(ticket.status)) {
    return false
  }

  const totalWindow = ticket.slaDueAt.getTime() - ticket.createdAt.getTime()
  const remaining = ticket.slaDueAt.getTime() - now.getTime()

  return remaining > 0 && remaining <= totalWindow * 0.25
}

module.exports = {
  calculateSlaDueAt,
  isNearingSlaBreach,
}
