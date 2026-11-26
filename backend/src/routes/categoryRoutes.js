const express = require('express');
const router = express.Router();

const {
    getWorkspaceCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} = require('../controllers/categoryController');

router.get('/workspace/:workspaceId', getWorkspaceCategories);
router.post('/create', createCategory);
router.put('/update/:id', updateCategory);
router.delete('/delete/:id', deleteCategory);

module.exports = router;