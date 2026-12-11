const prisma = require('../prismaClient');
const { parsePositiveInt } = require('../utils/validators');
const { checkWorkspaceMember } = require('../utils/workspacePermission');

async function requireTransactionWorkspaceMember(req, res, next) {
    try {
        const transactionId = parsePositiveInt(req.params.id);
        if (!transactionId) {
            return res.status(400).json({
                error: 'Transaction ID không hợp lệ!',
            });
        }

        const transaction = await prisma.transaction.findUnique({
            where: {
                id: transactionId,
            },
        });

        if (!transaction) {
            return res.status(404).json({
                error: 'Không tìm thấy giao dịch!',
            });
        }

        const member = await checkWorkspaceMember(transaction.workspaceId, req.user.id);

        if (!member) {
            return res.status(403).json({
                error: 'Bạn không có quyền truy cập giao dịch này!',
            });
        }

        const isOwnerOrAdmin = member.role === 'OWNER' || member.role === 'ADMIN';

        const isCreator = transaction.createdById === req.user.id;

        if (!isOwnerOrAdmin && !isCreator) {
            return res.status(403).json({
                error: 'Bạn không có quyền chỉnh sửa giao dịch này!',
            });
        }

        req.transaction = transaction;
        req.workspace = {
            id: transaction.workspaceId,
            member,
        };
        next();
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi kiểm tra quyền giao dịch!',
        });
    }
}

module.exports = { requireTransactionWorkspaceMember };