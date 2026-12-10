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

router.post('/create',authenticateToken, requireWorkspaceMember, createTransaction);

router.get('/workspace/:workspaceId', authenticateToken, requireWorkspaceMember, getWorkspaceTransactions);

router.put('/update/:id', authenticateToken, requireTransactionWorkspaceMember, updateTransaction);

router.delete('/delete/:id', authenticateToken, requireTransactionWorkspaceMember, deleteTransaction);

module.exports = router;