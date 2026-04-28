const express = require('express')
const router = express.Router()
const {
  getTickets,
  getTicket,
  createTicket,
  deleteTicket,
  updateTicket,
  assignTicket,
  escalateTicket,
  refreshRiskFlags,
  rateTicket,
} = require('../controllers/ticketController')

const { protect, authorize } = require('../middleware/authMiddleware')
const { ROLES } = require('../constants/itsm')

// Re-route into note router
const noteRouter = require('./noteRoutes')
router.use('/:ticketId/notes', noteRouter)

router.route('/').get(protect, getTickets).post(protect, createTicket)
router
  .route('/refresh-risk')
  .post(protect, authorize(ROLES.ADMIN), refreshRiskFlags)

router
  .route('/:id/assign')
  .put(protect, authorize(ROLES.ADMIN), assignTicket)

router
  .route('/:id/escalate')
  .put(protect, authorize(ROLES.ADMIN, ROLES.IT_STAFF), escalateTicket)

router
  .route('/:id/rate')
  .put(protect, authorize(ROLES.EMPLOYEE), rateTicket)

router
  .route('/:id')
  .get(protect, getTicket)
  .delete(protect, deleteTicket)
  .put(protect, updateTicket)

module.exports = router
