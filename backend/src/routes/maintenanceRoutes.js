const express = require('express');
const maintenanceController = require('../controllers/maintenanceController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../constants/roles');
const { createMaintenanceValidator } = require('../validators');
const { param } = require('express-validator');

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.post('/', createMaintenanceValidator, validate, maintenanceController.createBlock);
router.get('/', maintenanceController.listBlocks);
router.delete(
  '/:id',
  param('id').isMongoId().withMessage('Invalid block ID'),
  validate,
  maintenanceController.deleteBlock
);

module.exports = router;
