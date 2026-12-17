const prisma = require('../prismaClient');
const { parsePositiveInt } = require('../utils/validators');
const { checkWorkspaceMember } = require('../utils/workspacePermission');

async function requireTransactionWorkspaceMember(req, res, next) {
    try {
        const rawTransactionId = req.params.id ?? req.body.transactionId;
        const transactionId = parsePositiveInt(rawTransactionId);

        if (!transactionId) {
            return res.status(400).json({
                error: 'Transaction ID không hợp lệ!',
            });
        }

        const transaction = await prisma.transaction.findUnique({
            where: {
                id: transactionId,
            },
            include: {
                workspace: {
                    select: {
                        type: true,
                    },
                },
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

        req.transaction = transaction;
        req.workspace = {
            id: transaction.workspaceId,
            type: transaction.workspace.type,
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

function requireRequestTransactionExists(req, res, next) {
    if (!req.transactionRequest?.transaction) {
        return res.status(404).json({
            error: 'Giao dịch liên quan không còn tồn tại!',
        });
    }

    next();
}


async function requireTransactionRequestMember(req, res, next) {
    try {
        const requestId = parsePositiveInt(req.params.requestId);

        if (!requestId) {
            return res.status(400).json({
                error: 'Request ID không hợp lệ!',
            });
        }

        const request = await prisma.transactionRequest.findUnique({
            where: { id: requestId },
            include: {
                transaction: true,
                workspace: {
                    select: {
                        id: true,
                        type: true,
                    },
                },
            },
        });

        if (!request) {
            return res.status(404).json({
                error: 'Không tìm thấy yêu cầu giao dịch!',
            });
        }

        const workspaceId = request.workspaceId;


        const member = await checkWorkspaceMember(
            workspaceId,
            req.user.id
        );

        if (!member) {
            return res.status(403).json({
                error: 'Bạn không có quyền truy cập yêu cầu này!',
            });
        }

        req.transactionRequest = request;

        req.transaction = request.transaction;

        req.workspace = {
            id: workspaceId,
            type: request.workspace.type,
            member,
        };

        next();
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi kiểm tra quyền yêu cầu giao dịch!',
        });
    }
}

module.exports = {
    requireTransactionWorkspaceMember,
    requireTransactionRequestMember,
    requireRequestTransactionExists,
};