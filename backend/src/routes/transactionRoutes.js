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
    requireTransactionRequestMember,
    requireRequestTransactionExists,
} = require('../middlewares/transactionMiddleware');

const {
    requireWorkspaceRoles,
} = require('../middlewares/workspaceRoleMiddleware')

const { 
    createTransactionRequest,
    reviewTransactionRequest,
    getWorkspaceTransactionRequests,
    getTransactionRequestDetail,
} = require('../controllers/transactionRequestController');


router.post('/create', authenticateToken, requireWorkspaceMember, createTransaction);

router.get('/workspace/:workspaceId', authenticateToken, requireWorkspaceMember, getWorkspaceTransactions);

router.put('/update/:id', authenticateToken, requireTransactionWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), updateTransaction);

router.delete('/delete/:id', authenticateToken, requireTransactionWorkspaceMember, requireWorkspaceRoles('OWNER', 'ADMIN'), deleteTransaction);

router.post('/:id/request', authenticateToken, requireTransactionWorkspaceMember, createTransactionRequest);

router.post(
    '/requests/:requestId/review',
    authenticateToken,
    requireTransactionRequestMember,
    requireRequestTransactionExists,
    requireWorkspaceRoles('OWNER', 'ADMIN'),
    reviewTransactionRequest
);

router.get(
    '/workspace/:workspaceId/requests',
    authenticateToken,
    requireWorkspaceMember,
    getWorkspaceTransactionRequests,
);

router.get(
    '/requests/:requestId',
    authenticateToken,
    requireTransactionRequestMember,
    getTransactionRequestDetail
);
module.exports = router;