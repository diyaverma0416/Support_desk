const asyncHandler = require('express-async-handler')
const mongoose = require('mongoose')

const Ticket = require('../models/ticketModel')
const User = require('../models/userModel')
const Asset = require('../models/assetModel')
const { ROLES, TICKET_CATEGORIES, TICKET_PRIORITIES } = require('../constants/itsm')
const logger = require('../utils/logger')
const { getBalancedStaffMember } = require('../services/assignmentService')
const { calculateSlaDueAt, isNearingSlaBreach } = require('../services/slaService')
const { canAccessTicket } = require('../utils/ticketAccess')
const { sendAssignmentEmail } = require('../services/notificationService')

const populateTicket = (query) =>
  query
    .populate('createdBy', 'employeeId name email role')
    .populate('assignedTo', 'employeeId name email role')
    .populate('escalatedTo', 'employeeId name email role')
    .populate('escalatedBy', 'employeeId name email role')

const normalizeTicketInput = (body) => {
  const categoryMap = {
    iPhone: 'Software',
    'Macbook Pro': 'Laptop',
    iMac: 'Laptop',
    iPad: 'Laptop',
  }

  const category = body.category || categoryMap[body.product] || 'Software'

  return {
    title: body.title || `${category} support request`,
    description: body.description,
    category,
    priority: body.priority || 'low',
    assetId: body.assetId || undefined,
  }
}

const buildAssetMatcher = (value) => {
  if (!value) {
    return []
  }

  if (mongoose.Types.ObjectId.isValid(value)) {
    return [{ _id: value }, { assetId: value }]
  }

  return [{ assetId: value }]
}

const attachAssetDetails = async (payload) => {
  if (!payload) {
    return payload
  }

  const tickets = Array.isArray(payload) ? payload : [payload]
  const matchers = tickets.flatMap((ticket) => buildAssetMatcher(ticket.assetId))

  if (!matchers.length) {
    return Array.isArray(payload)
      ? tickets.map((ticket) => ({ ...ticket, asset: null }))
      : { ...payload, asset: null }
  }

  const assets = await Asset.find({ $or: matchers })
    .select('assetId type failureCount assignedUser assignedStaff repairHistory')
    .populate('assignedUser', 'employeeId name email role')
    .populate('assignedStaff', 'employeeId name email role')

  const assetMap = new Map()
  assets.forEach((asset) => {
    const serialized = {
      ...asset.toObject(),
      replacementRecommended: asset.failureCount > 3,
    }
    assetMap.set(asset.assetId, serialized)
    assetMap.set(asset._id.toString(), serialized)
  })

  const output = tickets.map((ticket) => ({
    ...ticket,
    asset: assetMap.get(ticket.assetId?.toString?.() || ticket.assetId) || null,
  }))

  return Array.isArray(payload) ? output : output[0]
}

const serializeTicket = async (ticket) => attachAssetDetails(ticket.toObject())
const serializeTickets = async (tickets) => attachAssetDetails(tickets.map((ticket) => ticket.toObject()))

const getTickets = asyncHandler(async (req, res) => {
  const filter = {}
  const { status, priority, category, search, escalated, page = 1, limit = 20 } = req.query

  if (req.user.role === ROLES.EMPLOYEE) {
    filter.createdBy = req.user.id
  }

  if (req.user.role === ROLES.IT_STAFF) {
    filter.assignedTo = req.user.id
  }

  if (status) {
    filter.status = status
  }

  if (priority) {
    filter.priority = priority
  }

  if (category) {
    filter.category = category
  }

  if (escalated === 'true') {
    filter.status = 'escalated'
  }

  if (search) {
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { assetId: { $regex: search, $options: 'i' } },
        ],
      },
    ]
  }

  const safeLimit = Math.min(Number(limit) || 20, 50)
  const currentPage = Math.max(Number(page) || 1, 1)
  const skip = (currentPage - 1) * safeLimit
  const [tickets, total] = await Promise.all([
    populateTicket(
      Ticket.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
    ),
    Ticket.countDocuments(filter),
  ])

  res.status(200).json({
    tickets: await serializeTickets(tickets),
    pagination: {
      total,
      page: currentPage,
      limit: safeLimit,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  })
})

const getTicket = asyncHandler(async (req, res) => {
  const ticket = await populateTicket(Ticket.findById(req.params.id))

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (!canAccessTicket(req.user, ticket)) {
    res.status(403)
    throw new Error('Not Authorized')
  }

  res.status(200).json(await serializeTicket(ticket))
})

const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, priority, assetId } = normalizeTicketInput(req.body)

  if (!title || !description) {
    res.status(400)
    throw new Error('Please add a title and description')
  }

  if (!TICKET_CATEGORIES.includes(category)) {
    res.status(400)
    throw new Error('Invalid category')
  }

  if (!TICKET_PRIORITIES.includes(priority)) {
    res.status(400)
    throw new Error('Invalid priority')
  }

  if (assetId) {
    const asset = await Asset.findOne({ assetId })

    if (!asset) {
      res.status(400)
      throw new Error('Selected asset does not exist')
    }
  }

  const assignedStaff = await getBalancedStaffMember()
  const now = new Date()

  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority,
    assetId,
    createdBy: req.user.id,
    assignedTo: assignedStaff ? assignedStaff._id : undefined,
    status: 'open',
    slaDueAt: calculateSlaDueAt(priority, now),
    history: [
      {
        action: 'CREATED',
        message: 'Ticket created.',
        performedBy: req.user.id,
        performedAt: now,
      },
      ...(assignedStaff
        ? [
            {
              action: 'ASSIGNED',
              message: `Auto-assigned to ${assignedStaff.name}.`,
              performedBy: req.user.id,
              performedAt: now,
            },
          ]
        : []),
    ],
  })

  logger.info('ticket_created', {
    ticketId: ticket._id,
    createdBy: req.user.id,
    assignedTo: assignedStaff ? assignedStaff._id : null,
  })

  if (assignedStaff) {
    await sendAssignmentEmail({ ticket, staff: assignedStaff })
  }

  res.status(201).json(await serializeTicket(await populateTicket(Ticket.findById(ticket._id))))
})

const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (req.user.role !== ROLES.ADMIN && ticket.createdBy.toString() !== req.user.id) {
    res.status(403)
    throw new Error('Only admins or ticket creators can delete tickets')
  }

  await ticket.deleteOne()

  res.status(200).json({ success: true })
})

const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (!canAccessTicket(req.user, ticket)) {
    res.status(403)
    throw new Error('Not Authorized')
  }

  const allowedUpdates = {}
  const requestedStatus = req.body.status
  const now = new Date()

  if (requestedStatus) {
    if (!['open', 'in-progress', 'resolved', 'closed', 'escalated'].includes(requestedStatus)) {
      res.status(400)
      throw new Error('Invalid status')
    }

    if (req.user.role === ROLES.EMPLOYEE) {
      res.status(403)
      throw new Error('Employees cannot change workflow status')
    }

    if (
      req.user.role === ROLES.IT_STAFF &&
      !['in-progress', 'resolved', 'escalated'].includes(requestedStatus)
    ) {
      res.status(403)
      throw new Error('IT staff can only start, resolve, or escalate tickets')
    }

    if (requestedStatus === 'closed' && req.user.role !== ROLES.ADMIN) {
      res.status(403)
      throw new Error('Only admins can close tickets')
    }

    allowedUpdates.status = requestedStatus

    if (requestedStatus === 'resolved' && !ticket.resolvedAt) {
      allowedUpdates.resolvedAt = now
      allowedUpdates.riskFlag = false

      if (ticket.assetId) {
        await Asset.findOneAndUpdate(
          { $or: buildAssetMatcher(ticket.assetId) },
          {
            $inc: { failureCount: 1 },
            $push: {
              repairHistory: {
                ticketId: ticket._id.toString(),
                issue: ticket.description,
                date: ticket.createdAt,
                resolvedAt: now,
              },
            },
          }
        )
      }
    }

    if (requestedStatus === 'escalated') {
      const admin = await User.findOne({ role: ROLES.ADMIN }).select('_id')
      allowedUpdates.escalatedAt = now
      allowedUpdates.escalatedTo = admin?._id
      allowedUpdates.escalatedBy = req.user.id
      allowedUpdates.riskFlag = true
    }

    if (requestedStatus === 'closed') {
      if (ticket.status !== 'resolved') {
        res.status(400)
        throw new Error('Only resolved tickets can be closed')
      }
      allowedUpdates.closedAt = now
      allowedUpdates.riskFlag = false
    }
  }

  ;['title', 'description', 'priority', 'category'].forEach((field) => {
    if (req.body[field] !== undefined && req.user.role !== ROLES.EMPLOYEE) {
      allowedUpdates[field] = req.body[field]
    }
  })

  const updatedTicket = await populateTicket(
    Ticket.findByIdAndUpdate(
      req.params.id,
      {
        $set: allowedUpdates,
        $push: {
          history: {
            action: 'UPDATED',
            message: `Ticket updated by ${req.user.name}.`,
            performedBy: req.user.id,
            performedAt: now,
          },
        },
      },
      { new: true, runValidators: true }
    )
  )

  res.status(200).json(await serializeTicket(updatedTicket))
})

const assignTicket = asyncHandler(async (req, res) => {
  const { assignedTo, status = 'in-progress' } = req.body

  const staff = await User.findOne({ _id: assignedTo, role: ROLES.IT_STAFF })

  if (!staff) {
    res.status(400)
    throw new Error('Tickets can only be assigned to IT staff')
  }

  if (!['in-progress', 'escalated'].includes(status)) {
    res.status(400)
    throw new Error('Assignment status must be in-progress or escalated')
  }

  const ticket = await populateTicket(
    Ticket.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          assignedTo: staff._id,
          status,
          escalatedBy: req.user.id,
          escalatedAt: status === 'escalated' ? new Date() : undefined,
          escalatedTo: status === 'escalated' ? staff._id : undefined,
          riskFlag: status === 'escalated',
        },
        $push: {
          history: {
            action: 'ASSIGNED',
            message:
              status === 'escalated'
                ? `Ticket escalated and assigned to ${staff.name}.`
                : `Ticket assigned to ${staff.name}.`,
            performedBy: req.user.id,
            performedAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true }
    )
  )

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  logger.info('ticket_assigned', {
    ticketId: ticket._id,
    assignedTo: staff._id,
    assignedBy: req.user.id,
    status,
  })

  await sendAssignmentEmail({ ticket, staff })

  res.status(200).json(await serializeTicket(ticket))
})

const escalateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (!canAccessTicket(req.user, ticket)) {
    res.status(403)
    throw new Error('Not Authorized')
  }

  ticket.status = 'escalated'
  ticket.escalatedAt = new Date()
  ticket.riskFlag = true
  ticket.escalatedTo = (await User.findOne({ role: ROLES.ADMIN }).select('_id'))?._id
  ticket.escalatedBy = req.user.id
  ticket.history.push({
    action: 'MANUAL_ESCALATION',
    message: req.body.reason || `Ticket escalated by ${req.user.name}.`,
    performedBy: req.user.id,
    performedAt: new Date(),
  })

  await ticket.save()

  logger.warn('ticket_manually_escalated', {
    ticketId: ticket._id,
    escalatedBy: req.user.id,
  })

  res.status(200).json(
    await serializeTicket(await populateTicket(Ticket.findById(ticket._id)))
  )
})

const rateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (req.user.role !== ROLES.EMPLOYEE || ticket.createdBy.toString() !== req.user.id) {
    res.status(403)
    throw new Error('Only the employee who created the ticket can rate it')
  }

  if (!['resolved', 'closed'].includes(ticket.status)) {
    res.status(400)
    throw new Error('Only resolved tickets can be rated')
  }

  const rating = Number(req.body.rating)

  if (rating < 1 || rating > 5) {
    res.status(400)
    throw new Error('Rating must be between 1 and 5')
  }

  ticket.rating = rating
  ticket.history.push({
    action: 'RATED',
    message: `Ticket rated ${rating}/5 by employee.`,
    performedBy: req.user.id,
    performedAt: new Date(),
  })
  await ticket.save()

  res.status(200).json(
    await serializeTicket(await populateTicket(Ticket.findById(ticket._id)))
  )
})

const refreshRiskFlags = asyncHandler(async (_, res) => {
  const tickets = await Ticket.find({ status: { $in: ['open', 'in-progress'] } })
  let updated = 0

  for (const ticket of tickets) {
    const riskFlag = isNearingSlaBreach(ticket)

    if (ticket.riskFlag !== riskFlag) {
      ticket.riskFlag = riskFlag
      await ticket.save()
      updated += 1
    }
  }

  res.status(200).json({ updated })
})

module.exports = {
  getTickets,
  getTicket,
  createTicket,
  deleteTicket,
  updateTicket,
  assignTicket,
  escalateTicket,
  refreshRiskFlags,
  rateTicket,
}
