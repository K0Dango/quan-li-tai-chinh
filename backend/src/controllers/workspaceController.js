const prisma = require('../prismaClient');
const {  parsePositiveInt } = require('../utils/validators');

const DEFAULT_CATEGORIES = [
    {
        name: 'Ăn uống',
        type: 'EXPENSE',
        children: [
            { name: 'Ăn', type: 'EXPENSE' },
            { name: 'Uống', type: 'EXPENSE' },
            { name: 'Tráng miệng', type: 'EXPENSE' },
        ],
    },
    {
        name: 'Di chuyển',
        type: 'EXPENSE',
        children: [
            { name: 'Xăng xe', type: 'EXPENSE' },
            { name: 'Gửi xe', type: 'EXPENSE' },
        ],
    },
    {
        name: 'Thu nhập',
        type: 'INCOME',
        children: [
            { name: 'Lương', type: 'INCOME' },
            { name: 'Thưởng', type: 'INCOME' },
        ],
    },
];

const createWorkspace = async (req, res) => {
    try {
        const { name, type, userId } = req.body;
        const numericUserId = parsePositiveInt(userId);
        console.log(numericUserId);
        const normalizedName = typeof name === 'string' ? name.trim() : '';
        const normalizedType = typeof type === 'string' ? type.trim() : '';

        if (!normalizedName || !normalizedType || !numericUserId) {
            return res.status(400).json({
                error: 'name, type và userId là bắt buộc!',
            });
        }

        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: numericUserId },
            });

            if (!user) {
                return { errorStatus: 404, errorMessage: 'Người dùng không tồn tại!' };
            }

            const newWorkspace = await tx.workspace.create({
                data: {
                    name: normalizedName,
                    type: normalizedType || 'PERSONAL',
                    members: {
                        create: {
                            userId: numericUserId,
                            role: 'OWNER',
                        },
                    },
                },
                include: {
                    members: {
                        include: {
                            user: {
                                select: { id: true, name: true, email: true },
                            },
                        },
                    },
                },
            });


            for (const group of DEFAULT_CATEGORIES) {
                const parentCat = await tx.category.create({
                    data: {
                        workspaceId: newWorkspace.id,
                        name: group.name,
                        type: group.type,
                        parentId: null,
                    },
                });

                for (const children of group.children || []) {
                    await tx.category.create({
                        data: {
                            workspaceId: newWorkspace.id,
                            name: children.name,
                            type: children.type,
                            parentId: parentCat.id,
                        },
                    });
                }
            }

            return { newWorkspace }
        })
        if (result.errorStatus) {
            return res.status(result.errorStatus).json({ error: result.errorMessage });
        }


        res.status(201).json({
            message: 'Tạo workspace thành công!',
            workspace: result.newWorkspace,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi server' });
    }
}

const getUserWorkspaces = async (req, res) => {
    try {
        const numericUserId = parsePositiveInt(req.params.userId)
        const workspaces = await prisma.workspace.findMany({
            where: {
                members: {
                    some: {
                        userId: numericUserId,
                    },
                },
            },
            include: {
                members: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true }, // Ẩn password của user đi cho an toàn
                        },
                    },
                },
            },
        })
        res.status(200).json({ workspaces });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi khi server lấy workspace' });
    }
};

module.exports = {
    createWorkspace,
    getUserWorkspaces,
}