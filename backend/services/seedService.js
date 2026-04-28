const bcrypt = require('bcryptjs')
const Asset = require('../models/assetModel')
const Ticket = require('../models/ticketModel')
const User = require('../models/userModel')
const { ROLES, TICKET_CATEGORIES, TICKET_PRIORITIES } = require('../constants/itsm')
const logger = require('../utils/logger')
const { calculateSlaDueAt } = require('./slaService')

const DEMO_PASSWORD = 'Password@123'

const demoUsers = [
  {
    employeeId: 'ADMIN-001',
    name: 'Aisha Admin',
    email: 'admin.demo@helpdesk.local',
    role: ROLES.ADMIN,
  },
  {
    employeeId: 'IT-001',
    name: 'Rohan Support',
    email: 'rohan.support@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-002',
    name: 'Maya Ops',
    email: 'maya.ops@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-003',
    name: 'Kabir Infra',
    email: 'kabir.infra@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-004',
    name: 'Neha Desk',
    email: 'neha.desk@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-005',
    name: 'Arjun Pager',
    email: 'arjun.pager@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-006',
    name: 'Meera Patch',
    email: 'meera.patch@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-007',
    name: 'Sahil NetOps',
    email: 'sahil.netops@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-008',
    name: 'Pooja SRE',
    email: 'pooja.sre@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-009',
    name: 'Vikram SecOps',
    email: 'vikram.secops@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'IT-010',
    name: 'Ira Helpdesk',
    email: 'ira.helpdesk@helpdesk.local',
    role: ROLES.IT_STAFF,
  },
  {
    employeeId: 'EMP-001',
    name: 'Anita Rao',
    email: 'anita.rao@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-002',
    name: 'Dev Malhotra',
    email: 'dev.malhotra@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-003',
    name: 'Sara Khan',
    email: 'sara.khan@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-004',
    name: 'Ishaan Patel',
    email: 'ishaan.patel@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-005',
    name: 'Nidhi Verma',
    email: 'nidhi.verma@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-006',
    name: 'Karan Singh',
    email: 'karan.singh@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-007',
    name: 'Priya Iyer',
    email: 'priya.iyer@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-008',
    name: 'Rahul Mehta',
    email: 'rahul.mehta@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-009',
    name: 'Simran Kaur',
    email: 'simran.kaur@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
  {
    employeeId: 'EMP-010',
    name: 'Aman Gupta',
    email: 'aman.gupta@helpdesk.local',
    role: ROLES.EMPLOYEE,
  },
]

const demoAssets = [
  { assetId: 'AST-001', type: 'Laptop', employeeIndex: 0, staffIndex: 0, failureCount: 1 },
  { assetId: 'AST-002', type: 'ERP', employeeIndex: 1, staffIndex: 1, failureCount: 0 },
  { assetId: 'AST-003', type: 'Software', employeeIndex: 2, staffIndex: 2, failureCount: 2 },
  { assetId: 'AST-004', type: 'Laptop', employeeIndex: 3, staffIndex: 0, failureCount: 3 },
  { assetId: 'AST-005', type: 'Software', employeeIndex: 4, staffIndex: 1, failureCount: 1 },
  { assetId: 'AST-006', type: 'ERP', employeeIndex: 0, staffIndex: 2, failureCount: 2 },
  { assetId: 'AST-007', type: 'Laptop', employeeIndex: 2, staffIndex: 0, failureCount: 4 },
  { assetId: 'AST-008', type: 'Software', employeeIndex: 1, staffIndex: 1, failureCount: 0 },
  { assetId: 'AST-009', type: 'Laptop', employeeIndex: 5, staffIndex: 3, failureCount: 0 },
  { assetId: 'AST-010', type: 'Printer', employeeIndex: 6, staffIndex: 4, failureCount: 2 },
  { assetId: 'AST-011', type: 'VPN', employeeIndex: 7, staffIndex: 5, failureCount: 1 },
  { assetId: 'AST-012', type: 'Email', employeeIndex: 8, staffIndex: 6, failureCount: 3 },
  { assetId: 'AST-013', type: 'Laptop', employeeIndex: 9, staffIndex: 7, failureCount: 1 },
  { assetId: 'AST-014', type: 'WiFi', employeeIndex: 0, staffIndex: 8, failureCount: 2 },
  { assetId: 'AST-015', type: 'Software', employeeIndex: 3, staffIndex: 9, failureCount: 0 },
  { assetId: 'AST-016', type: 'ERP', employeeIndex: 4, staffIndex: 2, failureCount: 1 },
  { assetId: 'AST-017', type: 'Laptop', employeeIndex: 2, staffIndex: 1, failureCount: 0 },
  { assetId: 'AST-018', type: 'Email', employeeIndex: 1, staffIndex: 0, failureCount: 2 },
  { assetId: 'AST-019', type: 'VPN', employeeIndex: 6, staffIndex: 5, failureCount: 0 },
  { assetId: 'AST-020', type: 'Printer', employeeIndex: 7, staffIndex: 4, failureCount: 4 },
]

const buildPassword = async (password) => {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

const ensureUsers = async () => {
  const hashedPassword = await buildPassword(DEMO_PASSWORD)

  for (const user of demoUsers) {
    const existingUser = await User.findOne({
      $or: [{ email: user.email }, { employeeId: user.employeeId }],
    }).select('_id')

    if (!existingUser) {
      await User.create({
        ...user,
        password: hashedPassword,
      })
    }
  }

  return User.find({
    $or: demoUsers.map((user) => ({
      $or: [{ email: user.email }, { employeeId: user.employeeId }],
    })),
  })
}

const ensureAssets = async (users) => {
  const employees = users.filter((user) => user.role === ROLES.EMPLOYEE)
  const staff = users.filter((user) => user.role === ROLES.IT_STAFF)

  for (const [index, asset] of demoAssets.entries()) {
    await Asset.updateOne(
      { assetId: asset.assetId },
      {
        $setOnInsert: {
          assetId: asset.assetId,
          type: asset.type,
          assignedUser: employees[asset.employeeIndex % employees.length]._id,
          assignedStaff: staff[asset.staffIndex % staff.length]._id,
          purchaseDate: new Date(2024, index % 12, 10 + index),
          failureCount: asset.failureCount,
          repairHistory:
            asset.failureCount > 0
              ? [
                  {
                    issue: `${asset.type} issue history`,
                    repairedAt: new Date(2025, index % 12, 5 + index),
                    notes: 'Seeded asset repair record.',
                  },
                ]
              : [],
        },
      },
      { upsert: true }
    )
  }

  return Asset.find({
    assetId: {
      $in: demoAssets.map((asset) => asset.assetId),
    },
  })
}

const ensureTickets = async (users, assets) => {
  const employees = users.filter((user) => user.role === ROLES.EMPLOYEE)
  const staff = users.filter((user) => user.role === ROLES.IT_STAFF)
  const admin = users.find((user) => user.role === ROLES.ADMIN)
  const unresolvedStatuses = ['open', 'in-progress', 'escalated']

  // Seed lots of tickets so the dashboard isn't empty.
  // Keep most tickets unresolved for demo purposes.
  const ticketCount = 60

  for (let index = 0; index < ticketCount; index += 1) {
    const createdBy = employees[index % employees.length]
    const assignedTo = staff[index % staff.length]
    const asset = assets[index % assets.length]
    const isResolved = index % 6 === 0
    const status = isResolved ? 'resolved' : unresolvedStatuses[index % unresolvedStatuses.length]
    const priority = TICKET_PRIORITIES[index % TICKET_PRIORITIES.length]
    const category = TICKET_CATEGORIES[index % TICKET_CATEGORIES.length]
    const title = `${category} incident ${index + 1}`
    const createdAt = new Date(Date.now() - (index + 1) * 12 * 60 * 60 * 1000)
    const resolvedAt =
      status === 'resolved' ? new Date(createdAt.getTime() + 2 * 60 * 60 * 1000) : undefined
    const escalatedAt =
      status === 'escalated'
        ? new Date(createdAt.getTime() + 3 * 60 * 60 * 1000)
        : undefined

    await Ticket.updateOne(
      { title, createdBy: createdBy._id },
      {
        $setOnInsert: {
          title,
          description: `Seeded helpdesk issue ${index + 1} for ${createdBy.name}.`,
          category,
          priority,
          status,
          createdBy: createdBy._id,
          assignedTo: assignedTo._id,
          assetId: asset._id,
          escalatedTo: status === 'escalated' ? admin?._id : undefined,
          slaDueAt: calculateSlaDueAt(priority, createdAt),
          resolvedAt,
          escalatedAt,
          rating: status === 'resolved' ? (index % 5) + 1 : undefined,
          riskFlag: status === 'escalated',
          createdAt,
          history: [
            {
              action: 'CREATED',
              message: 'Seeded ticket created.',
              performedBy: createdBy._id,
              performedAt: createdAt,
            },
            {
              action: 'ASSIGNED',
              message: `Assigned to ${assignedTo.name}.`,
              performedBy: admin?._id,
              performedAt: new Date(createdAt.getTime() + 30 * 60 * 1000),
            },
            ...(status === 'in-progress'
              ? [
                  {
                    action: 'STATUS_UPDATED',
                    message: 'Marked as in-progress.',
                    performedBy: assignedTo._id,
                    performedAt: new Date(createdAt.getTime() + 60 * 60 * 1000),
                  },
                ]
              : []),
            ...(status === 'escalated'
              ? [
                  {
                    action: 'ESCALATED',
                    message: 'Escalated due to SLA risk.',
                    performedBy: assignedTo._id,
                    performedAt: escalatedAt,
                  },
                ]
              : []),
            ...(status === 'resolved'
              ? [
                  {
                    action: 'RESOLVED',
                    message: 'Resolved for demo dataset.',
                    performedBy: assignedTo._id,
                    performedAt: resolvedAt,
                  },
                ]
              : []),
          ],
        },
      },
      { upsert: true }
    )
  }
}

const seedDemoData = async () => {
  if (process.env.SEED_DEMO_DATA === 'false') {
    return
  }

  const users = await ensureUsers()
  const assets = await ensureAssets(users)
  await ensureTickets(users, assets)

  logger.info('seed_demo_data_ready', {
    users: users.length,
    assets: assets.length,
    tickets: 60,
  })
}

module.exports = {
  seedDemoData,
  DEMO_PASSWORD,
}
