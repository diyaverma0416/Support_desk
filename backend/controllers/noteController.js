const asyncHandler = require('express-async-handler')

const Note = require('../models/noteModel')
const Ticket = require('../models/ticketModel')
const { ROLES } = require('../constants/itsm')
const { canAccessTicket } = require('../utils/ticketAccess')

// NOTE: no need to get the user, we already have them on req object from
// protect middleware. The protect middleware already checks for valid user.

// @desc    Get notes for a ticket
// @route   GET /api/tickets/:ticketId/notes
// @access  Private
const getNotes = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (!canAccessTicket(req.user, ticket)) {
    res.status(403)
    throw new Error('User not authorized')
  }

  const notes = await Note.find({ ticket: req.params.ticketId })

  res.status(200).json(notes)
})

// @desc    Create ticket note
// @route   POST /api/tickets/:ticketId/notes
// @access  Private
const addNote = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId)

  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }

  if (!canAccessTicket(req.user, ticket)) {
    res.status(403)
    throw new Error('User not authorized')
  }

  const note = await Note.create({
    text: req.body.text,
    isStaff: [ROLES.ADMIN, ROLES.IT_STAFF].includes(req.user.role),
    ticket: req.params.ticketId,
    user: req.user.id,
    staffId: [ROLES.ADMIN, ROLES.IT_STAFF].includes(req.user.role)
      ? req.user.employeeId
      : undefined,
  })

  ticket.history.push({
    action: 'NOTE_ADDED',
    message: `Note added by ${req.user.name}.`,
    performedBy: req.user.id,
    performedAt: new Date(),
  })
  await ticket.save()

  res.status(200).json(note)
})

module.exports = {
  getNotes,
  addNote,
}
