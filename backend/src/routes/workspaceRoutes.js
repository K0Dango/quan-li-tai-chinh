const express = require('express');
const router = express.Router();
const { createWorkspace, getUserWorkspaces, getWorkspaceMembers, addWorkspaceMember,
    updateWorkspaceMemberRole,
    removeWorkspaceMember
 } = require('../controllers/workspaceController.js')

const authenticateToken = require('../middlewares/authMiddleware.js');

const { requireWorkspaceMember, } = require('../middlewares/workspaceMiddleware.js');

const { requireWorkspaceRoles } = require('../middlewares/workspaceRoleMiddleware.js')

router.post('/create', authenticateToken, createWorkspace);
router.get('/', authenticateToken, getUserWorkspaces);
router.get(
    '/:workspaceId/members',
    authenticateToken,
    requireWorkspaceMember,
    getWorkspaceMembers
);

router.post(
    '/:workspaceId/members',
    authenticateToken,
    requireWorkspaceMember,
    requireWorkspaceRoles('OWNER', 'ADMIN'),
    addWorkspaceMember
);

router.patch(
    '/:workspaceId/members/:memberId/role',
    authenticateToken,
    requireWorkspaceMember,
    requireWorkspaceRoles('OWNER', 'ADMIN'),
    updateWorkspaceMemberRole
);

router.delete(
    '/:workspaceId/members/:memberId',
    authenticateToken,
    requireWorkspaceMember,
    requireWorkspaceRoles('OWNER', 'ADMIN'),
    removeWorkspaceMember
);

module.exports = router;