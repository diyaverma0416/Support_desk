const ROLES = {
  ADMIN: 'admin',
  IT_STAFF: 'it_staff',
  EMPLOYEE: 'employee',
}

const TICKET_CATEGORIES = ['ERP', 'Laptop', 'Network', 'Software']
const TICKET_PRIORITIES = ['low', 'medium', 'high']
const TICKET_STATUSES = ['open', 'in-progress', 'resolved', 'closed', 'escalated']
const ASSET_TYPES = ['Laptop', 'ERP', 'Software', 'Server']

const SLA_HOURS = {
  high: 2,
  medium: 8,
  low: 24,
}

module.exports = {
  ROLES,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  ASSET_TYPES,
  SLA_HOURS,
}
