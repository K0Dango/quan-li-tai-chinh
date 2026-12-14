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


module.exports = {
    checkWorkspaceMember,
};