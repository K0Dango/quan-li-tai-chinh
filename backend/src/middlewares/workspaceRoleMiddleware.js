function requireWorkspaceRoles(...allowedRoles) {
    return (req, res, next) => {
        try {
            const member = req.workspace?.member;
            if(!member) {
                return res.status(403).json({
                    error: 'Bạn không có quyền truy cập Workspace này!',
                });
            }

            if (!allowedRoles.includes(member.role)) {
                return res.status(403).json({
                    error: 'Bạn không có quyền thực hiện thao tác này!',
                });
            }

            next();
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                error: 'Lỗi khi kiểm tra vai trò Workspace!',
            });        
        }
    };
}

module.exports = {requireWorkspaceRoles};