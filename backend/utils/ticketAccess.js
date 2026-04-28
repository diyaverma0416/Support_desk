const { ROLES } = require('../constants/itsm')

const canAccessTicket = (user, ticket) => {
  if (!user || !ticket) {
    return false
  }

  if (user.role === ROLES.ADMIN) {
    return true
  }

  if (
    user.role === ROLES.IT_STAFF &&
    ticket.assignedTo &&
    (ticket.assignedTo._id?.toString?.() || ticket.assignedTo.toString()) ===
      user._id.toString()
  ) {
    return true
  }

  return (ticket.createdBy._id?.toString?.() || ticket.createdBy.toString()) === user._id.toString()
}

module.exports = { canAccessTicket }
