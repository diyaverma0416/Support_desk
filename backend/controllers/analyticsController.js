const asyncHandler = require('express-async-handler')
const Ticket = require('../models/ticketModel')
const Asset = require('../models/assetModel')
const { ROLES } = require('../constants/itsm')

const getScope = (user) => {
  if (user.role === ROLES.IT_STAFF) {
    return { assignedTo: user._id }
  }

  if (user.role === ROLES.EMPLOYEE) {
    return { createdBy: user._id }
  }

  return {}
}

const getDashboardStats = asyncHandler(async (req, res) => {
  const scope = getScope(req.user)
  const pendingScope = { ...scope, status: { $in: ['open', 'in-progress'] } }
  const resolvedScope = { ...scope, status: { $in: ['resolved', 'closed'] } }
  const escalatedScope = { ...scope, status: 'escalated' }

  const [
    totalTickets,
    pendingTickets,
    escalatedTickets,
    resolvedTickets,
    resolution,
    ticketsPerStaff,
    weeklyOverview,
    ratings,
    assetRisks,
  ] = await Promise.all([
    Ticket.countDocuments(scope),
    Ticket.countDocuments(pendingScope),
    Ticket.countDocuments(escalatedScope),
    Ticket.countDocuments(resolvedScope),
    Ticket.aggregate([
      { $match: { ...scope, resolvedAt: { $exists: true } } },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          averageResolutionMs: { $avg: '$resolutionMs' },
        },
      },
    ]),
    Ticket.aggregate([
      { $match: { ...scope, assignedTo: { $ne: null } } },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'staff',
        },
      },
      { $unwind: '$staff' },
      {
        $project: {
          _id: 0,
          staffId: '$staff._id',
          employeeId: '$staff.employeeId',
          name: '$staff.name',
          count: 1,
        },
      },
      { $sort: { count: -1, name: 1 } },
    ]),
    Ticket.aggregate([
      {
        $match: {
          ...scope,
          createdAt: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Ticket.aggregate([
      { $match: { ...scope, rating: { $exists: true } } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Asset.find({ failureCount: { $gte: 3 } })
      .select('assetId type failureCount')
      .sort({ failureCount: -1 }),
  ])

  const completionRate = totalTickets
    ? Number(((resolvedTickets / totalTickets) * 100).toFixed(2))
    : 0

  res.status(200).json({
    role: req.user.role,
    totalTickets,
    pendingTickets,
    escalatedTickets,
    averageResolutionTimeMs: Math.round(resolution[0]?.averageResolutionMs || 0),
    ticketsPerStaff,
    completionRate,
    weeklyOverview,
    ratings,
    assetRisks,
  })
})

const getMetrics = asyncHandler(async (_, res) => {
  const [total, pending, escalated, resolved] = await Promise.all([
    Ticket.countDocuments(),
    Ticket.countDocuments({ status: { $in: ['open', 'in-progress'] } }),
    Ticket.countDocuments({ status: 'escalated' }),
    Ticket.countDocuments({ status: { $in: ['resolved', 'closed'] } }),
  ])

  res.type('text/plain').send(
    [
      '# HELP helpdesk_tickets_total Total tickets in the system',
      '# TYPE helpdesk_tickets_total gauge',
      `helpdesk_tickets_total ${total}`,
      '# HELP helpdesk_tickets_pending Pending unresolved tickets',
      '# TYPE helpdesk_tickets_pending gauge',
      `helpdesk_tickets_pending ${pending}`,
      '# HELP helpdesk_tickets_escalated Escalated tickets',
      '# TYPE helpdesk_tickets_escalated gauge',
      `helpdesk_tickets_escalated ${escalated}`,
      '# HELP helpdesk_tickets_resolved Resolved tickets',
      '# TYPE helpdesk_tickets_resolved gauge',
      `helpdesk_tickets_resolved ${resolved}`,
      '',
    ].join('\n')
  )
})

module.exports = {
  getDashboardStats,
  getMetrics,
}
