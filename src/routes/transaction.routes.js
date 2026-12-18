const {Router} = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { createTransaction } = require('../controllers/transaction.controller');
const transactionRouter = Router();

/**
 * POST /api/transactions
 * @description Create a new transaction for the authenticated user
 * @access Private
 */

transactionRouter.post("/", authMiddleware, createTransaction);

module.exports = transactionRouter;