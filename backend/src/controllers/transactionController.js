const prisma = require('../prismaClient')
const { parsePositiveInt } = require('../utils/validators')

function parseTransactionDate(dateInput) {
    if (!dateInput) {
        return new Date();
    }

    const str = String(dateInput).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        return new Date(`${str}T00:00:00.000`)
    }

    const normalized = str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str;
    const parsed = new Date(normalized);

    // if (Number.isNaN(parsed.getTime())){
    //     return null;
    // }

    // return parsed;
    return Number.isNaN(parsed.getTime()) ? null : parsed
}

const transactionInclude = {
    user: {
        select: { id: true, name: true, email: true },
    },
    workspace: {
        select: { id: true, name: true, type: true },
    },
    category: {
        select: {
            id: true,
            name: true,
            type: true,
            parent: {
                select: { id: true, name: true },
            },
        },
    },
};

const createTransaction = async (req, res) => {
    try {
        const { workspaceId, userId, type, amount, categoryId, description, date } = req.body;
        const numericWorkspaceId = parsePositiveInt(workspaceId);
        const numericUserId = parsePositiveInt(userId);
        const numericCategoryId = parsePositiveInt(categoryId);
        const numericAmount = parsePositiveInt(amount);

        if (!numericWorkspaceId || !numericUserId || !type || !numericAmount) {
            return res.status(400).json({
                error: 'Chưa nhập đủ thông tin!',
            })
        }

        if (!['INCOME', 'EXPENSE'].includes(type)) {
            return res.status(400).json({
                error: 'Kiểu dữ liệu không hợp lý!',
            })
        }

        if (Number.isNaN(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({
                error: 'Số tiền phải là số lớn hơn 0!',
            })
        }

        const member = await prisma.workspaceMember.findFirst({
            where: {
                workspaceId: numericWorkspaceId,
                userId: numericUserId,
            },
        });

        if (!member) {
            return res.status(400).json({
                error: 'Người dùng không thuộc danh sách này hoặc không gian không tồn tại!',
            });
        }

        const parsedDate = parseTransactionDate(date);
        console.log(parsedDate)
        if (!parsedDate) {
            return res.status(400).json({
                error: 'Định dạng date không hợp lệ! Dùng YYYY-MM-DD hoặc YYYY-MM-DDTHH:mm',
            })
        }

        const category = await prisma.category.findUnique({
            where: { id: numericCategoryId }
        })
        if (!category || category.workspaceId !== numericWorkspaceId) {
            return res.status(400).json({ error: 'Danh mục không tồn tại trong workspace này!' });
        }
        if (category.type !== type) {
            return res.status(400).json({
                error: `Danh mục "${category.name}" thuộc loại ${category.type}, không khớp với giao dịch ${type}!`,
            });
        }

        const newTransaction = await prisma.transaction.create({
            data: {
                workspaceId: numericWorkspaceId,
                userId: numericUserId,
                type,
                amount: numericAmount,
                categoryId: numericCategoryId,
                date: parsedDate,
                description: description || '',
            },
            include: transactionInclude,
        });

        res.status(201).json({
            message: 'Tạo giao dịch thành công!',
            transaction: newTransaction,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi tạo giao dịch!' });
    }
};

const getWorkspaceTransactions = async (req, res) => {
    try {
        const numericWorkspaceId = parsePositiveInt(req.params.workspaceId);

        const transactions = await prisma.transaction.findMany({
            where: {
                workspaceId: numericWorkspaceId,
            },
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
                category: {
                    select: { id: true, name: true }
                }
            },
            orderBy: {
                date: 'desc',
            },
        });

        let totalIncome = 0;
        let totalExpense = 0;

        for (const trans of transactions) {
            const value = parsePositiveInt(trans.amount);
            if (trans.type === 'INCOME') {
                totalIncome += value;
            } else if (trans.type === 'EXPENSE') {
                totalExpense += value;
            }
        }

        const balance = totalIncome - totalExpense;

        res.status(200).json({
            summary: {
                totalIncome,
                totalExpense,
                balance,
            },
            transactions,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi lấy danh sách giao dịch!' });
    }
};

const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const numericId = parsePositiveInt(id);
        const { type, amount, categoryId, description, date } = req.body;
        const numericCategoryId = parsePositiveInt(categoryId);


        const existing = await prisma.transaction.findUnique({
            where: { id: numericId },
        })

        if (!existing) {
            return res.status(400).json({ error: 'Không tìm thấy giao dịch!' });
        }
        const updateData = {};

        if (type !== undefined) {
            if (!['INCOME', 'EXPENSE'].includes(type)) {
                return res.status(400).json({ error: 'Loại chi tiêu không hợp lệ!' });
            }
            updateData.type = type;
        }

        if (amount !== undefined) {
            const numericAmount = parsePositiveInt(amount);
            if (Number.isNaN(numericAmount) || numericAmount <= 0) {
                return res.status(400).json({ error: 'Số tiền phải là số lớn hơn 0!', });
            }
            updateData.amount = numericAmount;
        }

        if (categoryId !== undefined) {
            const category = await prisma.category.findUnique({
                where: { id: numericCategoryId },
            })

            if (!category || category.workspaceId !== existing.workspaceId) {
                return res.status(400).json({ error: 'Danh mục không tồn tại!' });
            }
            if (category.type !== targetType) {
                return res.status(400).json({
                    error: `Danh mục "${category.name}" không khớp với loại giao dịch ${targetType}!`,
                });
            }
            updateData.categoryId = numericCategoryId;
        }

        if (description !== undefined) { updateData.description = description }

        if (date !== undefined) {
            const parsedDate = parseTransactionDate(date);
            if (!parsedDate) {
                return res.status(400).json({ error: 'Định dạng ngày không hợp lệ!' });
            }
            updateData.date = parsedDate;
        }

        const updatedTransaction = await prisma.transaction.update({
            where: { id: numericId },
            data: updateData,
            include: transactionInclude,
        })

        res.status(200).json({
            message: 'Cập nhật giao dịch thành công!',
            transaction: updatedTransaction,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi kết nối server' });
    }
}

const deleteTransaction = async (req, res) => {
    try {
        const numericId = parsePositiveInt(req.params.id);

        const existing = await prisma.transaction.findUnique({
            where: { id: numericId },
        });
        if (!existing) {
            return res.status(400).json({ error: "Giao dịch không tồn tại!" })
        }

        await prisma.transaction.delete({ where: { id: numericId } });

        res.status(200).json({
            message: 'Xóa giao dịch thành công!',
            deletedId: numericId,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server khi xóa giao dịch!' });
    }
}

module.exports = {
    createTransaction,
    getWorkspaceTransactions,
    updateTransaction,
    deleteTransaction,
}