const asyncHandler = require('express-async-handler')
const mongoose = require('mongoose')
const Asset = require('../models/assetModel')
const { ROLES } = require('../constants/itsm')

const buildAssetLookup = (value) => {
  if (mongoose.Types.ObjectId.isValid(value)) {
    return { $or: [{ _id: value }, { assetId: value }] }
  }

  return { assetId: value }
}

const canAccessAsset = (user, asset) => {
  if (user.role === ROLES.ADMIN) {
    return true
  }

  if (
    user.role === ROLES.IT_STAFF &&
    asset.assignedStaff &&
    asset.assignedStaff._id.toString() === user._id.toString()
  ) {
    return true
  }

  return (
    user.role === ROLES.EMPLOYEE &&
    asset.assignedUser &&
    asset.assignedUser._id.toString() === user._id.toString()
  )
}

const getAssets = asyncHandler(async (req, res) => {
  const filter = {}
  const { search } = req.query

  if (req.user.role === ROLES.IT_STAFF) {
    filter.assignedStaff = req.user._id
  }

  if (req.user.role === ROLES.EMPLOYEE) {
    filter.assignedUser = req.user._id
  }

  const assets = await Asset.find(filter)
    .populate('assignedUser', 'employeeId name email role')
    .populate('assignedStaff', 'employeeId name email role')
    .sort({ failureCount: -1, assetId: 1 })

  const normalizedSearch = search?.trim().toLowerCase()
  const filteredAssets = normalizedSearch
    ? assets.filter((asset) => {
        const assetCode = asset.assetId?.toLowerCase() || ''
        const employeeName = asset.assignedUser?.name?.toLowerCase() || ''
        return assetCode.includes(normalizedSearch) || employeeName.includes(normalizedSearch)
      })
    : assets

  res.status(200).json(filteredAssets)
})

const getAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOne(buildAssetLookup(req.params.id))
    .populate('assignedUser', 'employeeId name email role')
    .populate('assignedStaff', 'employeeId name email role')

  if (!asset) {
    res.status(404)
    throw new Error('Asset not found')
  }

  if (!canAccessAsset(req.user, asset)) {
    res.status(403)
    throw new Error('Not authorized to view this asset')
  }

  res.status(200).json({
    ...asset.toObject(),
    assignedTo: asset.assignedUser,
    replacementRecommended: asset.failureCount > 3,
  })
})

const createAsset = asyncHandler(async (req, res) => {
  const { assetId, type, assignedUser, assignedTo, assignedStaff, purchaseDate } = req.body

  if (!assetId || !type) {
    res.status(400)
    throw new Error('Please include assetId and type')
  }

  const asset = await Asset.create({
    assetId,
    type,
    assignedUser: assignedTo || assignedUser,
    assignedStaff,
    purchaseDate,
  })

  res.status(201).json(asset)
})

const updateAsset = asyncHandler(async (req, res) => {
  const allowed = ['assetId', 'type', 'assignedUser', 'assignedStaff', 'purchaseDate', 'failureCount']
  const updates = {}

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }

  if (req.body.assignedTo !== undefined) {
    updates.assignedUser = req.body.assignedTo
  }

  const asset = await Asset.findOneAndUpdate(buildAssetLookup(req.params.id), updates, {
    new: true,
    runValidators: true,
  })

  if (!asset) {
    res.status(404)
    throw new Error('Asset not found')
  }

  res.status(200).json(asset)
})

const addRepairHistory = asyncHandler(async (req, res) => {
  const { issue, ticketId, date, resolvedAt } = req.body

  if (!issue) {
    res.status(400)
    throw new Error('Please include issue')
  }

  const asset = await Asset.findOneAndUpdate(
    buildAssetLookup(req.params.id),
    {
      $inc: { failureCount: 1 },
      $push: {
        repairHistory: {
          ticketId,
          issue,
          date: date || new Date(),
          resolvedAt: resolvedAt || new Date(),
        },
      },
    },
    { new: true, runValidators: true }
  )

  if (!asset) {
    res.status(404)
    throw new Error('Asset not found')
  }

  res.status(200).json(asset)
})

module.exports = {
  getAssets,
  getAsset,
  createAsset,
  updateAsset,
  addRepairHistory,
}
