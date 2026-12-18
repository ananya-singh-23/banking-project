const express= require('express');

const cookieParser= require('cookie-parser');
const app= express();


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
module.exports= app;