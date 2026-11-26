const express = require('express');
const router = express.Router();
const {createWorkspace, getUserWorkspaces} = require('../controllers/workspaceController.js')

router.post('/create', createWorkspace);
router.get('/user/:userId', getUserWorkspaces);

module.exports = router;