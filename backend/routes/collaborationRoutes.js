const express = require('express');
const {
  getCollaborations,
  createCollaboration,
  updateCollaboration,
  deleteCollaboration,
} = require('../controllers/collaborationController');
const authMiddleware = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getCollaborations);
router.post('/', authMiddleware, requireRole('Marketing'), createCollaboration);
router.put('/:id', authMiddleware, requireRole('Marketing'), updateCollaboration);
router.delete('/:id', authMiddleware, requireRole('Marketing'), deleteCollaboration);

module.exports = router;
