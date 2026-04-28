const asyncHandler = require('express-async-handler')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const User = require('../models/userModel')
const { ROLES } = require('../constants/itsm')
const { getJwtSecret } = require('../middleware/authMiddleware')

const sanitizeUser = (user) => ({
  _id: user._id,
  employeeId: user.employeeId,
  name: user.name,
  email: user.email,
  role: user.role,
  isAdmin: user.role === ROLES.ADMIN,
})

// @desc    Register a new user
// @route   /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { employeeId, name, email, password, role } = req.body

  // Validation
  if (!employeeId || !name || !email || !password || !role) {
    res.status(400)
    throw new Error('Please include employeeId, name, email, password, and role')
  }

  if (![ROLES.EMPLOYEE, ROLES.IT_STAFF].includes(role)) {
    res.status(400)
    throw new Error('Public registration is available for employees and IT staff only')
  }

  // Find if user already exists
  const userExists = await User.findOne({ $or: [{ email }, { employeeId }] })

  if (userExists) {
    res.status(400)
    throw new Error('User with this email or employee ID already exists')
  }

  // Hash password
  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash(password, salt)

  // Create user
  const user = await User.create({
    employeeId,
    name,
    email,
    password: hashedPassword,
    role,
  })

  if (user) {
    res.status(201).json({
      ...sanitizeUser(user),
      token: generateToken(user._id),
    })
  } else {
    res.status(400)
    throw new error('Invalid user data')
  }
})

// @desc    Login a user
// @route   /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  const user = await User.findOne({ email })

  // Check user and passwords match
  if (user && (await bcrypt.compare(password, user.password))) {
    res.status(200).json({
      ...sanitizeUser(user),
      token: generateToken(user._id),
    })
  } else {
    res.status(401)
    throw new Error('Invalid credentials')
  }
})

// @desc    Get current user
// @route   /api/users/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(sanitizeUser(req.user))
})

// @desc    Get users
// @route   GET /api/users
// @access  Admin
const getUsers = asyncHandler(async (_, res) => {
  const users = await User.find().select('-password').sort({ role: 1, name: 1 })
  res.status(200).json(users)
})

// @desc    Create a user as admin
// @route   POST /api/users/manage
// @access  Admin
const createUser = asyncHandler(async (req, res) => {
  const { employeeId, name, email, password, role } = req.body

  if (!employeeId || !name || !email || !password || !role) {
    res.status(400)
    throw new Error('Please include employeeId, name, email, password, and role')
  }

  if (!Object.values(ROLES).includes(role)) {
    res.status(400)
    throw new Error('Invalid role')
  }

  const userExists = await User.findOne({ $or: [{ email }, { employeeId }] })

  if (userExists) {
    res.status(400)
    throw new Error('User with this email or employee ID already exists')
  }

  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash(password, salt)

  const user = await User.create({
    employeeId,
    name,
    email,
    password: hashedPassword,
    role,
  })

  res.status(201).json(sanitizeUser(user))
})

// @desc    Update a user as admin
// @route   PUT /api/users/:id
// @access  Admin
const updateUser = asyncHandler(async (req, res) => {
  const allowed = ['employeeId', 'name', 'email', 'role']
  const updates = {}

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }

  if (updates.role && !Object.values(ROLES).includes(updates.role)) {
    res.status(400)
    throw new Error('Invalid role')
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).select('-password')

  if (!user) {
    res.status(404)
    throw new Error('User not found')
  }

  res.status(200).json(user)
})

// Generate token
const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d',
  })
}

module.exports = {
  registerUser,
  loginUser,
  getMe,
  getUsers,
  createUser,
  updateUser,
}
