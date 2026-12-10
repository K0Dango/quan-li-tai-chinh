const express = require('express')
const cors = require('cors')
require('dotenv').config();
const prisma = require('./src/prismaClient');

const app = express();
const PORT = process.env.PORT || 5000;

const workspaceRouter = require('./src/routes/workspaceRoutes.js')
const transactionRouter = require('./src/routes/transactionRoutes.js')
const categoryRouetr = require('./src/routes/categoryRoutes.js')
const authRouter = require('./src/routes/authRoutes.js')

app.use(cors());
app.use(express.json());


app.get('/', (req, res) => {
    res.send('Server quản lý tài chính đang chạy');
});


app.use('/api/auth', authRouter);
app.use('/api/workspaces', workspaceRouter);
app.use('/api/transactions', transactionRouter);
app.use('/api/categories', categoryRouetr);

app.listen(PORT, () => {
    console.log(`Server dang chay tai http://localhost:${PORT}`);
});

