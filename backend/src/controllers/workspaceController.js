const prisma = require('../prismaClient');
const { parsePositiveInt } = require('../utils/validators');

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
        const { name, type } = req.body;
        const userId = req.user.id;
        const normalizedName = typeof name === 'string' ? name.trim() : '';
        const normalizedType = typeof type === 'string' ? type.trim() : '';

        if (!normalizedName || !normalizedType) {
            return res.status(400).json({
                error: 'Tên và loại là bắt buộc!',
            });
        }

        const validTypes = ['PERSONAL', 'GROUP', 'BUSINESS'];

        if (!validTypes.includes(normalizedType)) {
            return res.status(400).json({
                message: 'Loại Workspace không hợp lệ!'
            });
        }

        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: userId },
            });

            if (!user) {
                return { errorStatus: 404, errorMessage: 'Người dùng không tồn tại!' };
            }

            const newWorkspace = await tx.workspace.create({
                data: {
                    name: normalizedName,
                    type: normalizedType,
                    members: {
                        create: {
                            userId: userId,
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


        return res.status(201).json({
            message: 'Tạo workspace thành công!',
            workspace: result.newWorkspace,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Lỗi server' });
    }
}

const getUserWorkspaces = async (req, res) => {
    try {
        const userId = req.user.id;

        const memberships = await prisma.workspaceMember.findMany({
            where: { userId },
            select: {
                role: true,
                workspace: {
                    select: { id: true, name: true },
                },
            },
            orderBy: { workspace: { createdAt: 'desc' } },
        });

        const workspaces = memberships.map((m) => ({
            id: m.workspace.id,
            name: m.workspace.name,
            role: m.role,
        }));

        return res.status(200).json({ workspaces });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Lỗi khi server lấy workspace' });
    }
};

const getWorkspaceMembers = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;

        const members = await prisma.workspaceMember.findMany({
            where: {
                workspaceId,
            },
            include: {
                user: {
                    select: {
                        id: true, name: true, email: true,
                    },
                },
            },
            orderBy: {
                id: 'asc',
            },
        });
        return res.status(200).json({ members });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi lấy danh sách thành viên!',
        });
    }
};

const addWorkspaceMember = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;

        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

        if (!email) {
            return res.status(400).json({
                error: 'Email là bắt buộc!',
            });
        }

        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, name: true, email: true },
        });

        if (!user) {
            return res.status(404).json({
                error: 'Không tìm thấy tài khoản với email này!',
            });
        }

        const existingMember = await prisma.workspaceMember.findUnique({
            where: {
                userId_workspaceId: {
                    userId: user.id, workspaceId: workspaceId,
                },
            },
        });

        if (existingMember) {
            return res.status(409).json({
                error: 'Người dùng đã là thành viên Workspace!',
            });
        }

        const newMember = await prisma.workspaceMember.create({
            data: {
                userId: user.id,
                workspaceId: workspaceId,
                role: 'MEMBER',
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        return res.status(201).json({
            message: 'Thêm thành viên thành công!',
            member: newMember,
        });
    } catch (error) {
        console.error(error);

        if (error.code === 'P2002') {
            return res.status(409).json({
                error: 'Người dùng đã là thành viên Workspace!',
            });
        }

        return res.status(500).json({
            error: 'Lỗi khi thêm thành viên!',
        });
    }
}

const updateWorkspaceMemberRole = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;
        const memberId = parsePositiveInt(req.params.memberId);

        const role = typeof req.body.role === 'string' ? req.body.role.trim().toUpperCase() : '';

        if (!memberId) {
            return res.status(400).json({
                error: 'Mã thành viên không hợp lệ!',
            });
        }

        if (!['ADMIN', 'MEMBER'].includes(role)) {
            return res.status(400).json({
                error: 'Vai trò không hợp lệ!',
            });
        }

        const targetMember = await prisma.workspaceMember.findFirst({
            where: {
                id: memberId, workspaceId,
            },
        });

        if (!targetMember) {
            return res.status(404).json({
                error: 'Không tìm thấy thành viên trong Workspace này!',
            });
        }

        if (targetMember.role === 'OWNER') {
            return res.status(403).json({
                error: 'Không thể thay đổi vai trò của OWNER!',
            });
        }

        if (
            req.workspace.member.role === 'ADMIN' &&
            targetMember.role !== 'MEMBER'
        ) {
            return res.status(403).json({
                error: 'ADMIN chỉ được thay đổi vai trò của MEMBER!',
            });
        }

        if (memberId === req.workspace.member.id) {
            return res.status(400).json({ error: 'Bạn không thể tự xóa chính mình!' });
        }

        const updatedMember = await prisma.workspaceMember.update({
            where: {
                id: targetMember.id,
            },
            data: {
                role,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        return res.status(200).json({
            message: 'Cập nhật vai trò thành công!',
            member: updatedMember,
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'P2025') {
            return res.status(404).json({
                error: 'Không tìm thấy thành viên!',
            });
        }

        return res.status(500).json({
            error: 'Lỗi khi cập nhật vai trò thành viên!',
        });
    }
}

const removeWorkspaceMember = async (req, res) => {
    try {
        const workspaceId = req.workspace.id;
        const memberId = parsePositiveInt(req.params.memberId);

        if (!memberId) {
            return res.status(400).json({
                error: 'Member ID không hợp lệ!',
            });
        }

        if (req.workspace.member.id === memberId) {
            return res.status(403).json({
                error: 'Bạn không thể tự xóa mình bằng chức năng quản lý thành viên!',
            });
        }

        const targetMember = await prisma.workspaceMember.findFirst({
            where: {
                id: memberId,
                workspaceId,
            },
        });

        if (!targetMember) {
            return res.status(404).json({
                error: 'Không tìm thấy thành viên trong Workspace này!',
            });
        }

        if (targetMember.role === 'OWNER') {
            return res.status(403).json({
                error: 'Không thể xóa OWNER khỏi Workspace!',
            });
        }

        if (
            req.workspace.member.role === 'ADMIN' &&
            targetMember.role !== 'MEMBER'
        ) {
            return res.status(403).json({
                error: 'ADMIN chỉ được xóa MEMBER!',
            });
        }

        await prisma.workspaceMember.delete({
            where: {
                id: targetMember.id,
            },
        });

        return res.status(200).json({
            message: 'Xóa thành viên khỏi Workspace thành công!',
        });
    } catch (error) {
        console.error(error);

        if (error.code === 'P2025') {
            return res.status(404).json({
                error: 'Không tìm thấy thành viên!',
            });
        }

        return res.status(500).json({
            error: 'Lỗi khi xóa thành viên!',
        });
    }
}

module.exports = {
    createWorkspace,
    getUserWorkspaces,
    getWorkspaceMembers,
    addWorkspaceMember,
    updateWorkspaceMemberRole,
    removeWorkspaceMember
}