const express = require('express');
const router = express.Router();

const {
    getWorkspaceTransactions,
    createTransaction,
    deleteTransaction,
} = require('../controllers/transactionController');

router.post('/create', createTransaction);

router.get('/workspace/:workspaceId', getWorkspaceTransactions);

router.delete('/delete/:id', deleteTransaction)

module.exports = router;