const prisma = require('../prismaClient');
const {checkWorkspaceMember } = require('../utils/workspacePermission');
const { parsePositiveInt } = require('../utils/validators');

async function requireWorkspaceMember(req, res, next) {
    try {
        const workspaceId = parsePositiveInt(req.params.workspaceId || req.body.workspaceId);
        if (!workspaceId) {
            return res.status(400).json({ error: 'Workspace ID không hợp lệ!', });
        }

        const member = await checkWorkspaceMember(workspaceId, req.user.id);

        if (!member) {
            return res.status(403).json({ error: 'Bạn không có quyền truy cập Workspace này!', });
        }

        req.workspace = { id: workspaceId, member, };
        next();
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Lỗi khi kiểm tra quyền Workspace!',
        });
    }
}

module.exports = {
    requireWorkspaceMember,
}