const express= require('express');
const path = require('path');
const fs = require('fs');

const cookieParser= require('cookie-parser');
const app= express();

// Middleware to parse JSON request bodies
app.use(express.json());
app.use(cookieParser());

const connectToDB = require('./config/db');
const cors = require('cors');

app.use(cors({ origin: true, credentials: true }));

app.use(async (req, res, next) => {
  await connectToDB();
  next();
});

/**
 * Routes required
 */
const authrouter= require('./routes/auth.routes');
const accountRouter= require('./routes/accounts.routes')
const transactionRouter= require('./routes/transaction.routes')
/**
 * use routes
 */
app.use("/api/auth",authrouter);
app.use("/api/accounts",accountRouter)
app.use("/api/transactions",transactionRouter)

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'Northstar Banking API',
    });
});

const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
        res.sendFile(path.join(frontendDist, 'index.html'));
    });
} else {
    app.get('/', (req, res) => {
        res.status(200).json({
            status: 'ok',
            service: 'Northstar Banking API',
            message: 'Backend is running',
            health: '/health',
        });
    });
}

module.exports= app;