const prisma = require('../prismaClient');
const { parsePositiveInt } = require('../utils/validators');
const { checkWorkspaceMember } = require('../utils/workspacePermission');

async function requireCategoryWorkspaceMember (req, res, next) {
    try {
        const categoryId = parsePositiveInt(req.params.id);

        if (!categoryId) {
            return res.status(400).json({
                error: 'Category ID không hợp lệ!',
            });
        }

        const category = await prisma.category.findUnique({
            where: {
                id: categoryId,
            },
        });

        if (!category) {
            return res.status(404).json({
                error: 'Không tìm thấy danh mục!',
            });
        }

        const member = await checkWorkspaceMember(
            category.workspaceId,
            req.user.id
        );

        if (!member) {
            return res.status(403).json({
                error: 'Bạn không có quyền truy cập danh mục này!',
            });
        }

        req.category = category;
        req.workspace = {
            id: category.workspaceId,
            member,
        };
        next();
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi kiểm tra quyền danh mục!',
        });
    }
}

module.exports = {
    requireCategoryWorkspaceMember,
};