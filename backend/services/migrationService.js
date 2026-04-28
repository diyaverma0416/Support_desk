const Ticket = require('../models/ticketModel')
const User = require('../models/userModel')
const { ROLES, TICKET_CATEGORIES, TICKET_PRIORITIES } = require('../constants/itsm')
const logger = require('../utils/logger')
const { calculateSlaDueAt } = require('./slaService')

const normalizeCategory = (ticket) => {
  const product = ticket.product || ticket.category

  if (TICKET_CATEGORIES.includes(product)) {
    return product
  }

  if (product === 'Macbook Pro' || product === 'iMac' || product === 'iPad') {
    return 'Laptop'
  }

  return 'Software'
}

const normalizePriority = (priority) => {
  if (TICKET_PRIORITIES.includes(priority)) {
    return priority
  }

  return 'low'
}

const normalizeStatus = (status) => {
  if (status === 'closed') {
    return 'resolved'
  }

  if (status === 'new') {
    return 'open'
  }

  if (['open', 'in-progress', 'resolved', 'escalated'].includes(status)) {
    return status
  }

  return 'open'
}

const migrateLegacyTickets = async () => {
  const fallbackEmployee = await User.findOne({ role: ROLES.EMPLOYEE }).select('_id')

  if (!fallbackEmployee) {
    return
  }

  const legacyTickets = await Ticket.find({
    $or: [
      { title: { $exists: false } },
      { category: { $exists: false } },
      { createdBy: { $exists: false } },
      { status: 'new' },
      { status: 'closed' },
      { product: { $exists: true } },
      { user: { $exists: true } },
    ],
  }).lean({ virtuals: true })

  for (const legacyTicket of legacyTickets) {
    const category = normalizeCategory(legacyTicket)
    const priority = normalizePriority(legacyTicket.priority)
    const status = normalizeStatus(legacyTicket.status)
    const createdBy = legacyTicket.createdBy || legacyTicket.user || fallbackEmployee._id
    const createdAt = legacyTicket.createdAt || new Date()

    await Ticket.updateOne(
      { _id: legacyTicket._id },
      {
        $set: {
          title: legacyTicket.title || `${category} support request`,
          description: legacyTicket.description || 'Legacy ticket migrated during bootstrap.',
          category,
          priority,
          status,
          createdBy,
          slaDueAt: legacyTicket.slaDueAt || calculateSlaDueAt(priority, createdAt),
          history: Array.isArray(legacyTicket.history)
            ? legacyTicket.history
            : [],
        },
      }
    )
  }

  if (legacyTickets.length) {
    logger.warn('legacy_tickets_migrated', { count: legacyTickets.length })
  }
}

module.exports = {
  migrateLegacyTickets,
}
