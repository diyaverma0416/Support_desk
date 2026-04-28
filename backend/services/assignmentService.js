const Ticket = require('../models/ticketModel')
const User = require('../models/userModel')
const { ROLES } = require('../constants/itsm')

const ACTIVE_STATUSES = ['open', 'in-progress', 'escalated']
const MAX_STAFF_POOL = 10

const getBalancedStaffMember = async () => {
  const staff = await User.find({ role: ROLES.IT_STAFF })
    .select('_id employeeId name email')
    .limit(MAX_STAFF_POOL)

  if (!staff.length) {
    return null
  }

  const workloads = await Ticket.aggregate([
    {
      $match: {
        status: { $in: ACTIVE_STATUSES },
        assignedTo: { $in: staff.map((member) => member._id) },
      },
    },
    { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
  ])

  const countByStaff = workloads.reduce((counts, workload) => {
    counts[workload._id.toString()] = workload.count
    return counts
  }, {})

  return staff
    .map((member) => ({
      member,
      count: countByStaff[member._id.toString()] || 0,
    }))
    .sort((a, b) => a.count - b.count || a.member.name.localeCompare(b.member.name))[0]
    .member
}

module.exports = {
  ACTIVE_STATUSES,
  getBalancedStaffMember,
}
