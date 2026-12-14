const express = require('express');
const router = express.Router();

const {
    getWorkspaceTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
} = require('../controllers/transactionController');

const authenticateToken = require('../middlewares/authMiddleware');

const {
    requireWorkspaceMember,
 } = require('../middlewares/workspaceMiddleware');

const {
    requireTransactionWorkspaceMember,
} = require('../middlewares/transactionMiddleware');

const {
    requireWorkspaceRoles,
} = require('../middlewares/workspaceRoleMiddleware')

router.post('/create',authenticateToken, requireWorkspaceMember, createTransaction);

router.get('/workspace/:workspaceId', authenticateToken, requireWorkspaceMember, getWorkspaceTransactions);

router.put('/update/:id', authenticateToken, requireTransactionWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), updateTransaction);

router.delete('/delete/:id', authenticateToken, requireTransactionWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), deleteTransaction);

module.exports = router;