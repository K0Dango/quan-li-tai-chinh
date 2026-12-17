const prisma = require('../prismaClient');
const { parsePositiveInt, parseTransactionDate, parseAmount } = require('../utils/validators')


const ALLOWED_UPDATE_FIELDS = [
    'amount',
    'type',
    'categoryId',
    'description',
    'date',
];

function buildTransactionSnapshot(transaction) {
    return {
        amount: String(transaction.amount),
        type: transaction.type,
        categoryId: transaction.categoryId,
        description: transaction.description,
        date: transaction.date.toISOString(),
    };
}

async function buildRequestedData(
    newData,
    transaction,
    workspaceId,
    db = prisma
) {

    if (
        !newData ||
        typeof newData !== 'object' ||
        Array.isArray(newData)
    ) {
        return {
            error: 'Dữ liệu chỉnh sửa không hợp lệ!',
        };
    }

    const invalidFields = Object.keys(newData).filter(
        field => !ALLOWED_UPDATE_FIELDS.includes(field)
    );

    if (invalidFields.length > 0) {
        return {
            error: `Không được phép thay đổi các trường: ${invalidFields.join(', ')}`,
        };
    }

    if (Object.keys(newData).length === 0) {
        return {
            error: 'Bạn chưa cung cấp thông tin cần thay đổi!',
        };
    }

    const requestedData = buildTransactionSnapshot(transaction);

    if (newData.amount !== undefined) {
        const amount = parseAmount(newData.amount);

        if (!amount) {
            return {
                error: 'Số tiền phải là số lớn hơn 0 và tối đa 2 chữ số thập phân!',
            };
        }

        requestedData.amount = amount;
    }

    if (newData.type !== undefined) {
        if (!['INCOME', 'EXPENSE'].includes(newData.type)) {
            return {
                error: 'Loại giao dịch không hợp lệ!',
            };
        }

        requestedData.type = newData.type;
    }

    if (newData.categoryId !== undefined) {
        const categoryId = parsePositiveInt(newData.categoryId);

        if (!categoryId) {
            return {
                error: 'Category ID không hợp lệ!',
            };
        }

        requestedData.categoryId = categoryId;
    }

    if (newData.description !== undefined) {
        if (
            newData.description !== null &&
            typeof newData.description !== 'string'
        ) {
            return {
                error: 'Mô tả giao dịch không hợp lệ!',
            };
        }

        requestedData.description = newData.description;
    }

    if (newData.date !== undefined) {
        const date = parseTransactionDate(newData.date);

        if (!date) {
            return {
                error: 'Định dạng ngày không hợp lệ!',
            };
        }

        requestedData.date = date.toISOString();
    }

    const category = await db.category.findUnique({
        where: {
            id: requestedData.categoryId,
        },
    });

    if (!category || category.workspaceId !== workspaceId) {
        return {
            error: 'Danh mục không tồn tại trong workspace này!',
        };
    }

    if (category.type !== requestedData.type) {
        return {
            error: 'Danh mục không khớp với loại giao dịch!',
        };
    }

    return { data: requestedData };
}



const createTransactionRequest = async (req, res) => {
    try {
        const userId = req.user.id;
        const transaction = req.transaction;
        const workspace = req.workspace;

        if (workspace.member.role === 'MEMBER' && transaction.createdById !== userId) {
            return res.status(403).json({
                error: 'Bạn chỉ được gửi yêu cầu cho giao dịch do chính mình tạo!',
            });
        }

        const {
            action,
            reason,
            newData,
            replaceExisting = false,
        } = req.body || {};

        if (!['GROUP', 'BUSINESS'].includes(workspace.type)) {
            return res.status(400).json({
                error: 'Chức năng yêu cầu chỉ áp dụng cho GROUP và BUSINESS!',
            });
        }

        if (!['UPDATE', 'DELETE'].includes(action)) {
            return res.status(400).json({
                error: 'Loại yêu cầu không hợp lệ!',
            });
        }

        if (typeof reason !== 'string' || !reason.trim()) {
            return res.status(400).json({
                error: 'Vui lòng nhập lý do yêu cầu!',
            });
        }


        if (action === 'DELETE' && newData !== undefined) {
            return res.status(400).json({
                error: 'Yêu cầu xóa không cần dữ liệu mới!',
            });
        }

        let requestedData = null;

        if (action === 'UPDATE') {
            const result = await buildRequestedData(
                newData,
                transaction,
                workspace.id
            );

            if (result.error) {
                return res.status(400).json({
                    error: result.error,
                });
            }

            requestedData = result.data;
        }

        if (typeof replaceExisting !== 'boolean') {
            return res.status(400).json({
                error: 'Giá trị thay đổi không hợp lệ!',
            });
        }

        const existingPending = await prisma.transactionRequest.findFirst({
            where: {
                transactionId: transaction.id,
                status: 'PENDING',
            },
        });

        if (existingPending && existingPending.requestedById !== userId) {
            return res.status(409).json({ error: 'Giao dịch này đang được chỉnh sửa từ cấp trên!' });
        }

        if (existingPending && !replaceExisting) {
            return res.status(409).json({
                code: 'PENDING_REQUEST_EXISTS',
                error: 'Giao dịch này đã có yêu cầu đang chờ duyệt!',
                existingRequest: {
                    id: existingPending.id,
                    action: existingPending.action,
                    createdAt: existingPending.createdAt,
                },
            });
        }

        const oldData = buildTransactionSnapshot(transaction);

        const newRequest = await prisma.$transaction(async (tx) => {
            if (existingPending) {
                const cancelResult = await tx.transactionRequest.updateMany({
                    where: {
                        id: existingPending.id,
                        status: 'PENDING',
                    },
                    data: {
                        status: 'CANCELLED',
                    },
                });

                if (cancelResult.count !== 1) {
                    throw new Error('PENDING_REQUEST_CHANGED');
                }
            }

            return await tx.transactionRequest.create({
                data: {
                    transactionId: transaction.id,
                    requestedById: userId,
                    workspaceId: workspace.id,
                    action,
                    reason: reason.trim(),
                    oldData,
                    newData: requestedData ?? undefined,
                },
            });
        });

        return res.status(201).json({
            message: 'Tạo yêu cầu thành công!',
            request: newRequest,
        });

    } catch (error) {

        console.error(error);

        if (error.message === 'PENDING_REQUEST_CHANGED') {
            return res.status(409).json({
                error: 'Yêu cầu cũ vừa được xử lý. Vui lòng tải lại dữ liệu!',
            });
        }

        return res.status(500).json({
            error: 'Lỗi khi tạo yêu cầu giao dịch!',
        });
    }
}

const reviewTransactionRequest = async (req, res) => {
    try {
        const userId = req.user.id;
        const request = req.transactionRequest;
        const { decision } = req.body || {}

        if (!['APPROVED', 'REJECTED'].includes(decision)) {
            return res.status(400).json({
                error: 'Quyết định duyệt không hợp lệ!',
            });
        }

        if (request.status !== 'PENDING') {
            return res.status(400).json({
                error: 'Yêu cầu này đã được xử lý trước đó!',
            });
        }

        const result = await prisma.$transaction(async (tx) => {
            const currentRequest = await tx.transactionRequest.findUnique({
                where: { id: request.id },
                include: {
                    transaction: true,
                },
            });
            if (!currentRequest || currentRequest.status !== 'PENDING') {
                throw new Error('REQUEST_ALREADY_PROCESSED');
            }
            if (!currentRequest.transaction) {
                throw new Error('TRANSACTION_NOT_FOUND');
            }

            const transaction = currentRequest.transaction;

            if (decision === 'APPROVED') {
                const currentData = buildTransactionSnapshot(transaction);

                function isSameSnapshot(a, b) {
                    return ALLOWED_UPDATE_FIELDS.every(
                        field => a[field] === b[field]
                    );
                }

                if (
                    !currentRequest.oldData ||
                    !isSameSnapshot(currentRequest.oldData, currentData)
                ) {
                    throw new Error('TRANSACTION_DATA_CHANGED');
                }
            }

            const claimRequest = await tx.transactionRequest.updateMany({
                where: {
                    id: currentRequest.id,
                    status: 'PENDING',
                },
                data: {
                    status: decision,
                    reviewedById: userId,
                    reviewedAt: new Date(),
                },
            });

            if (claimRequest.count !== 1) {
                throw new Error('REQUEST_ALREADY_PROCESSED');
            }


            if (decision === 'REJECTED') {
                return await tx.transactionRequest.findUnique({
                    where: { id: currentRequest.id },
                });
            }

            if (currentRequest.action === 'UPDATE') {
                const newData = currentRequest.newData;

                const validation = await buildRequestedData(
                    newData,
                    transaction,
                    transaction.workspaceId,
                    tx
                );

                if (validation.error) {
                    throw new Error('INVALID_REQUEST_DATA');
                }

                await tx.transaction.update({
                    where: {
                        id: transaction.id,
                    },
                    data: {
                        amount: validation.data.amount,
                        type: validation.data.type,
                        categoryId: validation.data.categoryId,
                        description: validation.data.description,
                        date: new Date(validation.data.date),
                    },
                });
            }

            else if (currentRequest.action === 'DELETE') {
                await tx.transaction.delete({
                    where: {
                        id: transaction.id,
                    },
                });
            } else {
                throw new Error('INVALID_REQUEST_ACTION');
            }

            return await tx.transactionRequest.findUnique({
                where: { id: currentRequest.id },
            });
        });

        return res.status(200).json({
            message: decision === 'APPROVED'
                ? 'Đã chấp thuận yêu cầu!'
                : 'Đã từ chối yêu cầu!',
            request: result,
        });

    } catch (error) {
        console.error(error);

        if (error.message === 'REQUEST_ALREADY_PROCESSED') {
            return res.status(409).json({
                error: 'Yêu cầu đã được xử lý!',
            });
        }

        if (error.message === 'TRANSACTION_NOT_FOUND') {
            return res.status(404).json({
                error: 'Giao dịch không còn tồn tại!',
            });
        }

        if (error.message === 'TRANSACTION_DATA_CHANGED') {
            return res.status(409).json({
                error: 'Giao dịch đã thay đổi kể từ khi gửi yêu cầu. Không thể duyệt yêu cầu này!',
            });
        }

        if (error.message === 'INVALID_REQUEST_DATA') {
            return res.status(400).json({
                error: 'Dữ liệu yêu cầu không còn hợp lệ!',
            });
        }

        if (error.message === 'INVALID_REQUEST_ACTION') {
            return res.status(400).json({
                error: 'Loại yêu cầu không hợp lệ!',
            });
        }

        return res.status(500).json({
            error: 'Lỗi khi xử lý yêu cầu giao dịch!',
        });
    }
}

const getWorkspaceTransactionRequests = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;
        const userId = req.user.id;
        const role = req.workspace.member.role;

        const { status } = req.query;

        const allowedStatuses = [
            'PENDING',
            'APPROVED',
            'REJECTED',
            'CANCELLED',
        ];

        if (
            status !== undefined && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                error: 'Trạng thái yêu cầu không hợp lệ!',
            });
        }

        const where = {
            workspaceId, ...(status && { status }),
        }

        if (role === 'MEMBER') {
            where.requestedById = userId;
        }

        const requests = await prisma.transactionRequest.findMany({
            where,
            include: {
                requestedBy: {
                    select: {
                        id: true, name: true,
                    },
                },
                reviewedBy: {
                    select: {
                        id: true, name: true,
                    },
                },
                transaction: {
                    select: {
                        id: true,
                        amount: true,
                        type: true,
                        description: true,
                        date: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return res.status(200).json({
            message: 'Lấy danh sách yêu cầu thành công!',
            requests,
        });


    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi lấy danh sách yêu cầu!',
        });
    }
}

const getTransactionRequestDetail = async (req, res) => {
    try {
        const requestId = parsePositiveInt(req.params.requestId);

        if (!requestId) {
            return res.status(400).json({
                error: 'Mã yêu cầu không hợp lệ!',
            });
        }

        const userId = req.user.id;
        const workspaceId = req.workspace.id;
        const role = req.workspace.member.role;

        const where = {
            id: requestId,
            workspaceId,
        };

        if (role === 'MEMBER') {
            where.requestedById = userId;
        }

        const request = await prisma.transactionRequest.findFirst({
            where,
            include: {
                requestedBy: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                reviewedBy: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                transaction: {
                    select: {
                        id: true,
                        amount: true,
                        type: true,
                        description: true,
                        date: true,
                        category: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!request) {
            return res.status(404).json({
                error: 'Không tìm thấy yêu cầu hoặc bạn không có quyền xem!',
            });
        }

        return res.status(200).json({
            message: 'Lấy chi tiết yêu cầu thành công!',
            request,
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi lấy chi tiết yêu cầu!',
        });
    }
}

module.exports = {
    createTransactionRequest,
    reviewTransactionRequest,
    getWorkspaceTransactionRequests,
    getTransactionRequestDetail,
};