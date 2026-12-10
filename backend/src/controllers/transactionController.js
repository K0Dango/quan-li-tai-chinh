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

    return Number.isNaN(parsed.getTime()) ? null : parsed
}

function parseAmount(value) {
    if (
        value === undefined || value === null || value === '' || typeof value === 'boolean'
    ) {
        return null;
    }

    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        return null;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(value).trim())) {
        return null;
    }

    return String(value).trim();
}

const transactionInclude = {
    createdBy: {
        select: { id: true, name: true, email: true }
    },
    paidBy: {
        select: { id: true, name: true, email: true }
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
        const userId = req.user.id;
        const workspaceId = req.workspace.id;
        const { type, amount, categoryId, description, date } = req.body;
        const numericCategoryId = parsePositiveInt(categoryId);
        const numericAmount = parseAmount(amount);

        if (!numericCategoryId || !type || !numericAmount) {
            return res.status(400).json({
                error: 'Chưa nhập đủ thông tin!',
            })
        }

        if (!['INCOME', 'EXPENSE'].includes(type)) {
            return res.status(400).json({
                error: 'Loại giao dịch không hợp lệ!',
            })
        }

        if (!numericAmount) {
            return res.status(400).json({
                error: 'Số tiền phải là số lớn hơn 0!',
            })
        }

        const parsedDate = parseTransactionDate(date);
        console.log(parsedDate)
        if (!parsedDate) {
            return res.status(400).json({
                error: 'Định dạng date không hợp lệ!',
            })
        }

        const category = await prisma.category.findUnique({
            where: { id: numericCategoryId }
        });
        if (!category || category.workspaceId !== workspaceId) {
            return res.status(400).json({ error: 'Danh mục không tồn tại trong workspace này!' });
        }
        if (category.type !== type) {
            return res.status(400).json({
                error: `Danh mục "${category.name}" thuộc loại ${category.type}, không khớp với giao dịch ${type}!`,
            });
        }

        const newTransaction = await prisma.transaction.create({
            data: {
                workspaceId: workspaceId,
                createdById: userId,
                paidById: userId,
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
        const workspaceId = req.workspace.id;

        const transactions = await prisma.transaction.findMany({
            where: {
                workspaceId: workspaceId,
            },
            include: transactionInclude,
            orderBy: {
                date: 'desc',
            },
        });

        let totalIncome = 0;
        let totalExpense = 0;

        for (const trans of transactions) {
            const value = Number(trans.amount);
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
        const existing = req.transaction;
        const numericId = existing.id;
        const { type, amount, categoryId, description, date } = req.body;

        const updateData = {};

        const targetType = type !== undefined ? type: existing.type;
        if (type !== undefined) {
            if (!['INCOME', 'EXPENSE'].includes(type)) {
                return res.status(400).json({ error: 'Loại giao dịch không hợp lệ!' });
            }
            updateData.type = type;
        }

        if (amount !== undefined) {
            const numericAmount = parseAmount(amount);
            if (!numericAmount) {
                return res.status(400).json({ error: 'Số tiền phải là số lớn hơn 0!', });
            }
            updateData.amount = numericAmount;
        }

        if (categoryId !== undefined) {
            const numericCategoryId = parsePositiveInt(categoryId);

            if (!numericCategoryId) {
                return res.status(400).json({
                    error: 'Category ID không hợp lệ!',
                });
            }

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
        } else if (type !== undefined && type !== existing.type) {
            const existingCategory = await prisma.category.findUnique({
                where: {
                    id: existing.categoryId,
                },
            });

            if (!existingCategory || existingCategory.type !== targetType) {
                return res.status(400).json({
                    error: 'Bạn cần chọn danh mục phù hợp với loại giao dịch mới!',
                });
            }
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
        const existing = req.transaction;
        const numericId = existing.id;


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