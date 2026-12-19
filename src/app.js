const express= require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const cookieParser= require('cookie-parser');
const app= express();



app.use(cors({
  origin: "https://banking-project-abup.vercel.app", // Replace with Vercel URL later for security
  credentials: true
}));


const defaultAllowedOrigins = [
    'https://frontend-one-orpin-22.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
];

const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...configuredOrigins])];

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Middleware to parse JSON request bodies
app.use(express.json());
app.use(cookieParser());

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