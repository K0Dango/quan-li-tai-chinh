const prisma = require('../prismaClient');

async function checkWorkspaceMember(workspaceId, userId) {
    const member = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId, workspaceId,
            },
        },
    });

    return member;
}

async function checkWorkspacePermission(
    workspaceId, userId, allowedRoles = []
) {
    const member = await checkWorkspaceMember(workspaceId, userId);

    if (!member) {
        return false;
    }

    return allowedRoles.includes(member.role);
}

module.exports = {
    checkWorkspaceMember,
    checkWorkspacePermission,
};