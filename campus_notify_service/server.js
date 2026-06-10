const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const loggerMiddleware = require('./middlewares/logger'); // <-- Logger import kiya
const notificationRoutes = require('./routes/notification.routes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();


app.use(express.json());

app.use(loggerMiddleware);

app.use((req, res, next) => {
    const studentId = req.headers['x-user-id'];
    if (!studentId) {
        return res.status(401).json({
            success: false,
            error: {
                code: "UNAUTHORIZED",
                message: "Missing mandatory 'X-User-Id' header for pre-authorized user identification."
            }
        });
    }
    req.studentId = studentId;
    next();
});


app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => {
    res.send("Notification System API is running...");
});

app.listen(PORT, () => {
    console.log(`[Server] Running smoothly on port ${PORT}`);
});