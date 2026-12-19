const {Router} = require('express');
const { authMiddleware ,systemAuthMiddleware} = require('../middleware/auth.middleware');
const { createTransaction,createInitialFundsTransaction,getTransactionsController,getLedgerController,sendTestEmailController } = require('../controllers/transaction.controller');
const transactionRouter = Router();

/**
 * POST /api/transactions
 * @description Create a new transaction for the authenticated user
 * @access Private
 */

transactionRouter.post("/", authMiddleware, createTransaction);
transactionRouter.get("/", authMiddleware, getTransactionsController);
transactionRouter.get("/ledger", authMiddleware, getLedgerController);
transactionRouter.post("/email/test", authMiddleware, sendTestEmailController);
/**
 * POST /api/transactions/system/initial_funds
 * @description Create a new initial funds transaction for the authenticated system user
 * @access Private (System User Only)
 */
transactionRouter.post("/system/initial_funds", systemAuthMiddleware, createInitialFundsTransaction);
module.exports = transactionRouter;