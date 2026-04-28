const jwt = require('jsonwebtoken')
const asyncHandler = require('express-async-handler')
const User = require('../models/userModel')

const getJwtSecret = () => process.env.JWT_SECRET || 'dev-only-change-this-secret'

const protect = asyncHandler(async (req, res, next) => {
  let token

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1]
      // Verify token
      const decoded = jwt.verify(token, getJwtSecret())
      // Get user from token
      req.user = await User.findById(decoded.id).select('-password')
      // NOTE: We need to check if a user was found
      // https://www.udemy.com/course/react-front-to-back-2022/learn/lecture/30591026#questions/17843570
      if (!req.user) {
        res.status(401)
        throw new Error('Not authorized')
      }

      next()
    } catch (error) {
      res.status(401)
      throw new Error('Not authorized: invalid token')
    }
  }

  if (!token) {
    res.status(401)
    throw new Error('Not authorized')
  }
})

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401)
      throw new Error('Not authorized')
    }

    if (!roles.includes(req.user.role)) {
      res.status(403)
      throw new Error('Forbidden: insufficient permissions')
    }

    next()
  }
}

module.exports = { protect, authorize, getJwtSecret }
