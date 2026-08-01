const express = require('express');
const spaceController = require('../controllers/spaceController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../constants/roles');
const {
  listSpacesValidator,
  spaceIdValidator,
  createSpaceValidator,
  updateSpaceValidator,
} = require('../validators');

const router = express.Router();

// Public (Visitor)
router.get('/', listSpacesValidator, validate, spaceController.listSpaces);
router.get('/:id', spaceIdValidator, validate, spaceController.getSpace);

// Admin only
router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  createSpaceValidator,
  validate,
  spaceController.createSpace
);

router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  updateSpaceValidator,
  validate,
  spaceController.updateSpace
);

router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  spaceIdValidator,
  validate,
  spaceController.deleteSpace
);

module.exports = router;
