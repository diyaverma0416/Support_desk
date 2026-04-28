const bcrypt = require('bcryptjs')
const User = require('../models/userModel')
const { ROLES } = require('../constants/itsm')
const logger = require('../utils/logger')
const { seedDemoData } = require('./seedService')
const { migrateLegacyTickets } = require('./migrationService')

const seedDefaultAdmin = async () => {
  const adminCount = await User.countDocuments({ role: ROLES.ADMIN })

  if (adminCount > 0 || process.env.SEED_DEFAULT_ADMIN === 'false') {
    return
  }

  const password = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@12345'
  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash(password, salt)

  await User.create({
    employeeId: process.env.DEFAULT_ADMIN_EMPLOYEE_ID || 'ADMIN-001',
    name: process.env.DEFAULT_ADMIN_NAME || 'System Admin',
    email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@helpdesk.local',
    password: hashedPassword,
    role: ROLES.ADMIN,
  })

  logger.warn('default_admin_seeded', {
    email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@helpdesk.local',
    message: 'Change the default admin password before production use.',
  })
}

const bootstrapSystem = async () => {
  await seedDefaultAdmin()
  await migrateLegacyTickets()
  await seedDemoData()
}

module.exports = { seedDefaultAdmin, bootstrapSystem }
