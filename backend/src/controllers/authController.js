const prisma = require('../prismaClient');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')


const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Vui lòng nhập đủ thông tin!'
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedName || !normalizedEmail) {
            return res.status(400).json({
                message: 'Tên và email không được để trống!'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Mật khẩu phải có ít nhất 8 ký tự!'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name: normalizedName,
                email: normalizedEmail,
                password: hashedPassword
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true
            }
        });

        return res.status(201).json({
            message: 'Đăng ký thành công!',
            user
        });
    } catch (error) {
        console.error('Đăng ký lỗi: ', error);

        if (error.code === 'P2002') {
            return res.status(400).json({
                message: 'Email này đã được sử dụng!'
            });
        }

        return res.status(500).json({
            message: 'Lỗi máy chủ khi đăng ký!'
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Vui lòng nhập email và mật khẩu!'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        });

        if (!user) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không chính xác!'
            })
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không chính xác!'
            })
        }

        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || 'id'
            }
        );

        return res.status(200).json({
            message: 'Đăng nhập thành công!',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Lỗi máy chủ khi đăng nhập!'
        });
    }
};

module.exports = {
    register,
    login
}