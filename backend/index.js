const express = require('express')
const cors = require('cors')
require('dotenv').config();
const prisma = require('./src/prismaClient');

const app = express();
const PORT = process.env.PORT || 5000;

const workspaceRouter = require('./src/routes/workspaceRoutes.js')
const transactionRouter = require('./src/routes/transactionRoutes.js')
const categoryRouetr = require('./src/routes/categoryRoutes.js')

app.use(cors());
app.use(express.json());

app.post('/api/test-user', async (req, res) => {
    try {
        const {name, email, password} = req.body;

        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password,
            },
        });

        res.status(201).json({
            message: 'Tạo user mới thành công vào database!',
            user: newUser,
        });
    } catch(error){
        console.error(error);
        res.status(500).json({error: 'Lỗi sever hoặc email đã tồn tại'});
    }
});

app.get('/', (req, res) => {
    res.send('Server quản lý tài chính đang chạy');
});

app.listen(PORT, () => {
    console.log(`Server dang chay tai http://localhost:${PORT}`);
});

app.use('/api/workspaces', workspaceRouter);
app.use('/api/transactions', transactionRouter);
app.use('/api/categories', categoryRouetr);




