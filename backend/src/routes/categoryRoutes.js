const express = require('express');
const router = express.Router();

const {
    getWorkspaceCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} = require('../controllers/categoryController');

const authenticateToken = require('../middlewares/authMiddleware');

const {
    requireWorkspaceMember,
} = require('../middlewares/workspaceMiddleware');

const {
    requireCategoryWorkspaceMember,
} = require('../middlewares/categoryMiddleware');

const {
    requireWorkspaceRoles,
} = require('../middlewares/workspaceRoleMiddleware');


router.get('/workspace/:workspaceId', authenticateToken, requireWorkspaceMember, getWorkspaceCategories);
router.post('/create', authenticateToken, requireWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), createCategory);
router.put('/update/:id', authenticateToken, requireCategoryWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), updateCategory);
router.delete('/delete/:id', authenticateToken, requireCategoryWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), deleteCategory);

module.exports = router;