require('dotenv').config()
require('colors')

const bcrypt = require('bcryptjs')
const connectDB = require('../config/db')
const User = require('../models/userModel')
const Ticket = require('../models/ticketModel')
const Asset = require('../models/assetModel')
const Note = require('../models/noteModel')
const { ROLES, TICKET_CATEGORIES, TICKET_PRIORITIES } = require('../constants/itsm')
const { calculateSlaDueAt } = require('../services/slaService')

const employeeFixtures = [
  ['ID101', 'aarav', 'Aarav Mehta'],
  ['ID102', 'diya', 'Diya Sharma'],
  ['ID103', 'kabir', 'Kabir Singh'],
  ['ID104', 'riya', 'Riya Patel'],
  ['ID105', 'vihaan', 'Vihaan Gupta'],
  ['ID106', 'anaya', 'Anaya Verma'],
  ['ID107', 'ishaan', 'Ishaan Nair'],
  ['ID108', 'kiara', 'Kiara Rao'],
  ['ID109', 'advik', 'Advik Kapoor'],
  ['ID110', 'myra', 'Myra Jain'],
  ['ID111', 'arjun', 'Arjun Das'],
  ['ID112', 'siya', 'Siya Kulkarni'],
  ['ID113', 'reyansh', 'Reyansh Batra'],
  ['ID114', 'tara', 'Tara Iyer'],
  ['ID115', 'krish', 'Krish Malhotra'],
]

const staffFixtures = [
  ['IT201', 'neha', 'Neha Sinha'],
  ['IT202', 'rahul', 'Rahul Menon'],
  ['IT203', 'pooja', 'Pooja Arora'],
  ['IT204', 'vikas', 'Vikas Shetty'],
  ['IT205', 'meera', 'Meera Chawla'],
  ['IT206', 'aman', 'Aman Joseph'],
]

const adminFixture = {
  employeeId: 'ADM001',
  username: 'admin',
  name: 'Admin Control',
  email: 'admin@gmail.com',
  role: ROLES.ADMIN,
}

const assetFixtures = [
  ['AST-101', 'Laptop', 0, 0, 1, 'Battery degradation reported twice in Q1.'],
  ['AST-102', 'ERP', 1, 1, 2, 'ERP sync lag observed after patch update.'],
  ['AST-103', 'Software', 2, 2, 0, 'Fresh software deployment.'],
  ['AST-104', 'Laptop', 3, 3, 3, 'Repeated motherboard diagnostics required.'],
  ['AST-105', 'Network', 4, 4, 2, 'Network endpoint adapter instability.'],
  ['AST-106', 'Software', 5, 5, 1, 'License activation mismatch fixed once.'],
  ['AST-107', 'ERP', 6, 0, 4, 'ERP node should be considered for replacement.'],
  ['AST-108', 'Laptop', 7, 1, 0, 'Healthy device under monitoring.'],
  ['AST-109', 'Software', 8, 2, 2, 'Plug-in conflict with vendor package.'],
  ['AST-110', 'Laptop', 9, 3, 1, 'Display cable reseated during last repair.'],
]

const ticketStatusPlan = [
  'open',
  'in-progress',
  'resolved',
  'escalated',
]

const categoryDescriptions = {
  Laptop: [
    'Laptop overheating during daily support operations',
    'Laptop keyboard intermittently stops responding',
    'Docking station causes monitor flicker on reconnect',
    'Laptop battery drains rapidly during meetings',
  ],
  ERP: [
    'ERP invoice module freezes during submission',
    'ERP report export runs slower than expected',
    'ERP access rights are not syncing after approval',
    'ERP login is failing for remote users',
  ],
  Software: [
    'Software license validation fails on launch',
    'Installed tool crashes after latest update',
    'PDF utility cannot save generated files',
    'Video conferencing app drops audio at random',
  ],
  Network: [
    'Office wifi disconnects every few minutes',
    'VPN tunnel reconnect loop for hybrid staff',
    'Shared printer loses network path mapping',
    'Switch port reports packet drops at peak hours',
  ],
}

const ensureUser = async ({ employeeId, username, name, email, role }) => {
  const password = `${username}123`
  const hashedPassword = await bcrypt.hash(password, 10)

  let user = await User.findOne({
    $or: [{ email }, { employeeId }],
  })

  if (!user) {
    user = await User.create({
      employeeId,
      name,
      email,
      password: hashedPassword,
      role,
    })
  } else {
    user.employeeId = employeeId
    user.name = name
    user.email = email
    user.password = hashedPassword
    user.role = role
    await user.save()
  }

  return user
}

const seedUsers = async () => {
  const admin = await ensureUser(adminFixture)

  const staff = []
  for (const [employeeId, username, name] of staffFixtures) {
    staff.push(
      await ensureUser({
        employeeId,
        username,
        name,
        email: `${username}@gmail.com`,
        role: ROLES.IT_STAFF,
      })
    )
  }

  const employees = []
  for (const [employeeId, username, name] of employeeFixtures) {
    employees.push(
      await ensureUser({
        employeeId,
        username,
        name,
        email: `${username}@gmail.com`,
        role: ROLES.EMPLOYEE,
      })
    )
  }

  return { admin, staff, employees }
}

const resetDemoCollections = async () => {
  await Note.deleteMany({})
  await Ticket.deleteMany({})
  await Asset.deleteMany({})
}

const resetUsers = async () => {
  await User.deleteMany({})
}

const seedAssets = async (employees, staff) => {
  const assets = []

  for (const [assetId, type, employeeIndex, staffIndex, failureCount, note] of assetFixtures) {
    const repairHistory =
      failureCount > 0
        ? Array.from({ length: failureCount }).map((_, index) => ({
            issue: `${type} issue ${index + 1}`,
            repairedAt: new Date(Date.now() - (failureCount - index) * 3 * 24 * 60 * 60 * 1000),
            notes: index === failureCount - 1 ? note : `Repair cycle ${index + 1} completed.`,
          }))
        : []

    const asset = await Asset.create({
      assetId,
      type: type === 'Network' ? 'Software' : type,
      assignedUser: employees[employeeIndex]._id,
      assignedStaff: staff[staffIndex]._id,
      purchaseDate: new Date(2024, (employeeIndex + 2) % 12, 10 + employeeIndex),
      failureCount,
      repairHistory,
    })

    assets.push({ ...asset.toObject(), displayType: type })
  }

  return assets
}

const buildTicketPlan = () => {
  const plan = []
  let employeePointer = 0
  let assetPointer = 0

  for (const category of TICKET_CATEGORIES) {
    categoryDescriptions[category].forEach((description, index) => {
      plan.push({
        category,
        title: `${category} Issue ${index + 1}`,
        description,
        status: ticketStatusPlan[index],
        priority: TICKET_PRIORITIES[(employeePointer + index) % TICKET_PRIORITIES.length],
        employeeIndex: employeePointer % employeeFixtures.length,
        assetIndex: assetPointer,
      })
      employeePointer += 1
      assetPointer = (assetPointer + 1) % assetFixtures.length
    })
  }

  return plan
}

const seedTickets = async (admin, staff, employees, assets) => {
  const ticketPlan = buildTicketPlan()
  const tickets = []
  const staffLoad = new Map(staff.map((member) => [member._id.toString(), 0]))

  const pickLeastBusyStaff = () =>
    [...staff].sort((left, right) => {
      const leftLoad = staffLoad.get(left._id.toString()) || 0
      const rightLoad = staffLoad.get(right._id.toString()) || 0
      return leftLoad - rightLoad || left.name.localeCompare(right.name)
    })[0]

  for (const [index, item] of ticketPlan.entries()) {
    const createdBy = employees[item.employeeIndex]
    const assignedTo = pickLeastBusyStaff()
    const asset = assets[item.assetIndex]
    const createdAt = new Date(Date.now() - (index + 1) * 6 * 60 * 60 * 1000)
    const resolvedAt =
      item.status === 'resolved'
        ? new Date(createdAt.getTime() + (index % 3 + 1) * 60 * 60 * 1000)
        : undefined
    const escalatedAt =
      item.status === 'escalated'
        ? new Date(createdAt.getTime() + 90 * 60 * 1000)
        : undefined
    const history = [
      {
        action: 'CREATED',
        message: `${item.title} created by ${createdBy.name}.`,
        performedBy: createdBy._id,
        performedAt: createdAt,
      },
      {
        action: 'ASSIGNED',
        message: `Assigned to ${assignedTo.name} based on current workload.`,
        performedBy: admin._id,
        performedAt: new Date(createdAt.getTime() + 15 * 60 * 1000),
      },
    ]

    if (item.status === 'in-progress') {
      history.push({
        action: 'UPDATED',
        message: `${assignedTo.name} started work on the ticket.`,
        performedBy: assignedTo._id,
        performedAt: new Date(createdAt.getTime() + 45 * 60 * 1000),
      })
    }

    if (item.status === 'resolved') {
      history.push(
        {
          action: 'UPDATED',
          message: `${assignedTo.name} moved the ticket to in-progress.`,
          performedBy: assignedTo._id,
          performedAt: new Date(createdAt.getTime() + 30 * 60 * 1000),
        },
        {
          action: 'UPDATED',
          message: `${assignedTo.name} resolved the ticket successfully.`,
          performedBy: assignedTo._id,
          performedAt: resolvedAt,
        },
        {
          action: 'RATED',
          message: `Employee rated the resolution ${(index % 5) + 1}/5.`,
          performedBy: createdBy._id,
          performedAt: new Date(resolvedAt.getTime() + 10 * 60 * 1000),
        }
      )
    }

    if (item.status === 'escalated') {
      history.push(
        {
          action: 'UPDATED',
          message: `${assignedTo.name} started investigation.`,
          performedBy: assignedTo._id,
          performedAt: new Date(createdAt.getTime() + 35 * 60 * 1000),
        },
        {
          action: 'MANUAL_ESCALATION',
          message: `Escalated by ${assignedTo.name} for admin review.`,
          performedBy: assignedTo._id,
          performedAt: escalatedAt,
        }
      )
    }

    const ticket = await Ticket.create({
      title: item.title,
      description: item.description,
      category: item.category,
      priority: item.priority,
      status: item.status,
      createdBy: createdBy._id,
      assignedTo: assignedTo._id,
      assetId: asset._id,
      escalatedTo: item.status === 'escalated' ? admin._id : undefined,
      slaDueAt: calculateSlaDueAt(item.priority, createdAt),
      resolvedAt,
      escalatedAt,
      riskFlag: item.status === 'escalated' || item.status === 'in-progress',
      rating: item.status === 'resolved' ? (index % 5) + 1 : undefined,
      history,
    })

    await Ticket.collection.updateOne(
      { _id: ticket._id },
      {
        $set: {
          createdAt,
          updatedAt:
            resolvedAt ||
            escalatedAt ||
            new Date(createdAt.getTime() + 2 * 60 * 60 * 1000),
        },
      }
    )

    tickets.push(ticket)

    if (item.status !== 'resolved') {
      staffLoad.set(
        assignedTo._id.toString(),
        (staffLoad.get(assignedTo._id.toString()) || 0) + 1
      )
    }
  }

  return tickets
}

const seedNotes = async (tickets, staff, employees) => {
  const targetTickets = tickets.filter((ticket) =>
    ['in-progress', 'resolved', 'escalated'].includes(ticket.status)
  )

  for (const [index, ticket] of targetTickets.entries()) {
    const staffUser = staff[index % staff.length]
    const employeeUser = employees[index % employees.length]

    await Note.create({
      user: staffUser._id,
      ticket: ticket._id,
      text: `Initial diagnostic note for ${ticket.title}.`,
      isStaff: true,
      staffId: staffUser.employeeId,
    })

    await Note.create({
      user: employeeUser._id,
      ticket: ticket._id,
      text: `Thanks, sharing one more update from the employee side.`,
      isStaff: false,
    })
  }
}

const run = async () => {
  try {
    await connectDB()

    await resetDemoCollections()
    await resetUsers()
    const { admin, staff, employees } = await seedUsers()
    const assets = await seedAssets(employees, staff)
    const tickets = await seedTickets(admin, staff, employees, assets)
    await seedNotes(tickets, staff, employees)

    const summary = {
      users: {
        admin: 1,
        staff: staff.length,
        employees: employees.length,
      },
      assets: assets.length,
      tickets: {
        total: tickets.length,
        open: tickets.filter((ticket) => ticket.status === 'open').length,
        inProgress: tickets.filter((ticket) => ticket.status === 'in-progress').length,
        resolved: tickets.filter((ticket) => ticket.status === 'resolved').length,
        escalated: tickets.filter((ticket) => ticket.status === 'escalated').length,
      },
    }

    console.log(JSON.stringify(summary, null, 2))
    process.exit(0)
  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

run()
