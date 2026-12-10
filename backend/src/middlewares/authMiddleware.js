const jwt = require('jsonwebtoken');
const { parsePositiveInt } = require('../utils/validators');

function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Bạn chưa đăng nhập!'
            });
        }

        const token = authHeader.split(' ')[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const userId = parsePositiveInt(decoded.userId);
        
        if (!userId) {
            return res.status(401).json({
                message: 'Thông tin người dùng trong token không hợp lệ!'
            });
        }

        req.user = {
            id: userId
        };

        next()
    } catch (error) {
        console.error(error)
        return res.status(401).json({
            message: 'Token không hợp lệ hoặc đã hết hạn!'
        })
    }
}

module.exports = authenticateToken;