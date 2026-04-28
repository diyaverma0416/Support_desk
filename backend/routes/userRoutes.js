const express = require('express')
const router = express.Router()
const {
  registerUser,
  loginUser,
  getMe,
  getUsers,
  createUser,
  updateUser,
} = require('../controllers/userController')

const { protect, authorize } = require('../middleware/authMiddleware')
const { ROLES } = require('../constants/itsm')

router.post('/', registerUser)
router.post('/login', loginUser)
router.get('/me', protect, getMe)
router.get('/', protect, authorize(ROLES.ADMIN), getUsers)
router.post('/manage', protect, authorize(ROLES.ADMIN), createUser)
router.put('/:id', protect, authorize(ROLES.ADMIN), updateUser)

module.exports = router
