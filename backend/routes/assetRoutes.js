const express = require('express')
const router = express.Router()
const {
  getAssets,
  getAsset,
  createAsset,
  updateAsset,
  addRepairHistory,
} = require('../controllers/assetController')
const { protect, authorize } = require('../middleware/authMiddleware')
const { ROLES } = require('../constants/itsm')

router
  .route('/')
  .get(protect, authorize(ROLES.ADMIN, ROLES.IT_STAFF, ROLES.EMPLOYEE), getAssets)
  .post(protect, authorize(ROLES.ADMIN), createAsset)

router
  .route('/:id')
  .get(protect, authorize(ROLES.ADMIN, ROLES.IT_STAFF, ROLES.EMPLOYEE), getAsset)
  .put(protect, authorize(ROLES.ADMIN), updateAsset)

router
  .route('/:id/repairs')
  .post(protect, authorize(ROLES.ADMIN, ROLES.IT_STAFF), addRepairHistory)

module.exports = router
