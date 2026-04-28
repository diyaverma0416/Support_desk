const mongoose = require('mongoose')
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = require('../constants/itsm')

const historySchema = mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    performedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
)

const ticketSchema = mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a ticket title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please enter a description of the issue'],
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: TICKET_CATEGORIES,
    },
    priority: {
      type: String,
      required: true,
      enum: TICKET_PRIORITIES,
      default: 'low',
    },
    status: {
      type: String,
      required: true,
      enum: TICKET_STATUSES,
      default: 'open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assetId: {
      type: String,
      trim: true,
    },
    escalatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    escalatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    slaDueAt: {
      type: Date,
    },
    resolvedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
    escalatedAt: {
      type: Date,
    },
    riskFlag: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    history: {
      type: [historySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

ticketSchema.virtual('user').get(function () {
  return this.createdBy
})

ticketSchema.virtual('product').get(function () {
  return this.category
})

module.exports = mongoose.model('Ticket', ticketSchema)
