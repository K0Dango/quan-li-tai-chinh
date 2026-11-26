const prisma = require('../prismaClient');
const { parsePositiveInt  } = require('../utils/validators');

const getWorkspaceCategories = async (req, res) => {
    try {
        const numericWorkspaceId = parsePositiveInt(req.params.workspaceId);
        if (!numericWorkspaceId) {
            return res.status(400).json({ error: 'Mã không gian làm việc không đúng' });
        }
        const categories = await prisma.category.findMany({
            where: {
                workspaceId: numericWorkspaceId,
                parent: null,
            },
            include: {
                children: {
                    orderBy: { id: 'asc' },
                },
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
        const { workspaceId, name, type, parentId } = req.body;
        const numericWorkspaceId = parsePositiveInt(workspaceId);
        if (!numericWorkspaceId || !name || !type) {
            return res.status(400).json({
                error: 'Chưa nhập đủ thông tin!',
            });
        }

        if (!['INCOME', 'EXPENSE'].includes(type)) {
            return res.status(400).json({ error: 'Kiểu dữ liệu không hợp lệ!' });
        }

        let numericParentId = null;

        if (parentId !== undefined && parentId !== null && parentId !== '') {
            numericParentId = parsePositiveInt( parentId);
            const parentCategory = await prisma.category.findUnique({
                where: {
                    id: numericParentId,
                },
            });

            if (!parentCategory) {
                return res.status(400).json({ error: 'Danh mục cha không tồn tại!' });
            }

            if (parentCategory.workspaceId !== Number(workspaceId)) {
                return res.status(400).json({
                    error: 'Danh mục cha không thuộc workspace này!',
                });
            }

            if (parentCategory.type !== type) {
                return res.status(400).json({
                    error: 'Danh mục con phải cùng loại (INCOME/EXPENSE) với danh mục cha!',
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
                workspaceId: Number(workspaceId),
                name: name,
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
        const numericId = parsePositiveInt(req.params.id);
        const { name } = req.body;

        if (!name || !String(name).trim()) {
            return res.status(400).json({ error: 'Tên danh mục không được để trống!' });
        }

        const existing = await prisma.category.findUnique({
            where: { id: numericId },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy danh mục!' });
        }

        const updated = await prisma.category.update({
            where: { id: numericId },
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
        const numericId = parsePositiveInt(req.params.id);

        const existing = await prisma.category.findUnique({
            where: { id: numericId },
            include: { children: true },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy danh mục!' });
        }

        await prisma.category.delete({
            where: { id: numericId },
        });

        res.status(200).json({
            message: 'Xóa danh mục thành công!',
            deletedId: numericId,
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