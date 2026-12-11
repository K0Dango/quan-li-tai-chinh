const prisma = require('../prismaClient');
const { parsePositiveInt } = require('../utils/validators');

const getWorkspaceCategories = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;
        const categories = await prisma.category.findMany({
            where: {
                workspaceId: workspaceId,
            },
            include: {
                parent: true,
                children: true,
            },
            orderBy: { id: 'asc' },
        });
        res.status(200).json(categories)
    } catch (error) {
        console.log(error)
        res.status(500).json({ error: 'Lỗi server khi lấy danh sách danh mục!' });
    }
}

const createCategory = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;
        const { name, type, parentId } = req.body;
        const categoryName = typeof name === 'string' ? name.trim() : '';

        if (!categoryName || !type) {
            return res.status(400).json({
                error: 'Chưa nhập đủ thông tin!',
            });
        }

        if (!['INCOME', 'EXPENSE'].includes(type)) {
            return res.status(400).json({ error: 'Kiểu dữ liệu không hợp lệ!' });
        }

        let numericParentId = null;

        if (parentId !== undefined && parentId !== null && parentId !== '') {
            numericParentId = parsePositiveInt(parentId);

            if (!numericParentId) {
                return res.status(400).json({
                    error: 'Category ID cha không hợp lệ!',
                });
            }
            const parentCategory = await prisma.category.findUnique({
                where: {
                    id: numericParentId,
                },
            });

            if (!parentCategory || parentCategory.workspaceId !== workspaceId) {
                return res.status(400).json({ error: 'Danh mục cha không tồn tại!' });
            }

            if (parentCategory.type !== type) {
                return res.status(400).json({
                    error: 'Danh mục con phải cùng loại với danh mục cha!',
                });
            }

            if (parentCategory.parentId !== null) {
                return res.status(400).json({
                    error: 'Chỉ hỗ trợ phân cấp tối đa 2 cấp (Cha -> Con)!',
                });
            }

        }

        const newCategory = await prisma.category.create({
            data: {
                workspaceId: workspaceId,
                name: categoryName,
                type: type,
                parentId: numericParentId,
            },
            include: {
                parent: { select: { id: true, name: true } },
                children: true,
            },
        });

        res.status(201).json({
            message: 'Tạo danh mục thành công!',
            category: newCategory,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi tạo danh mục!' });
    }
};

const updateCategory = async (req, res) => {
    try {
        const existing = req.category;
        const { name } = req.body;

        if (!name || !String(name).trim()) {
            return res.status(400).json({ error: 'Tên danh mục không được để trống!' });
        }

        const updated = await prisma.category.update({
            where: { id: existing.id },
            data: { name: String(name).trim() },
            include: {
                parent: { select: { id: true, name: true } },
                children: true,
            },
        });

        res.status(200).json({
            message: 'Cập nhật danh mục thành công!',
            category: updated,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi cập nhật danh mục!' });
    }
}

const deleteCategory = async (req, res) => {
    try {
        const existing = req.category;

        const childCount = await prisma.category.count({
            where: {
                parentId: existing.id,
            },
        });

        if (childCount > 0) {
            return res.status(400).json({
                error: 'Không thể xóa danh mục đang có danh mục con!',
            });
        }

        const transactionCount = await prisma.transaction.count({
            where: {
                categoryId: existing.id,
            },
        });

        if (transactionCount > 0) {
            return res.status(400).json({
                error: 'Không thể xóa danh mục đang được sử dụng trong giao dịch!',
            });
        }

        await prisma.category.delete({
            where: { id: existing.id },
        });

        res.status(200).json({
            message: 'Xóa danh mục thành công!',
            deletedId: existing.id,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi xóa danh mục!' });

    }
}

module.exports = {
    getWorkspaceCategories,
    createCategory,
    updateCategory,
    deleteCategory,
};