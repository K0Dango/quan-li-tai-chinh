const express = require('express');
const router = express.Router();
const {createWorkspace, getUserWorkspaces} = require('../controllers/workspaceController.js')

const authenticateToken = require('../middlewares/authMiddleware.js');

router.post('/create',authenticateToken, createWorkspace);
router.get('/', authenticateToken, getUserWorkspaces);

module.exports = router;