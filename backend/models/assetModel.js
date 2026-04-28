const mongoose = require('mongoose')
const { ASSET_TYPES } = require('../constants/itsm')

const repairHistorySchema = mongoose.Schema(
  {
    ticketId: {
      type: String,
    },
    issue: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
    },
  },
  { _id: false }
)

const assetSchema = mongoose.Schema(
  {
    assetId: {
      type: String,
      required: [true, 'Please add an asset ID'],
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: ASSET_TYPES,
    },
    assignedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    purchaseDate: {
      type: Date,
    },
    repairHistory: {
      type: [repairHistorySchema],
      default: [],
    },
    failureCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Asset', assetSchema)
