const express = require("express")
const { authMiddleware } = require("../middleware/auth.middleware")
const { createAccountcontroller ,getAllAccountsController,getAccountBalanceController} = require("../controllers/account.controlller")
const router=express.Router()


/**
 * -POST /api/accounts
 * @description Create a new account for the authenticated user
 * @access Private
 */
router.post("/",authMiddleware,createAccountcontroller)

/**
 * GET /api/accounts
 * @description Get all accounts for the authenticated user
 * @access Private
 */
router.get("/",authMiddleware,getAllAccountsController)

/**
 * get /api/accounts/balance/:id
 * @description Get the balance of a specific account for the authenticated user
 * @access Private
 */
router.get("/balance/:id", authMiddleware, getAccountBalanceController);

module.exports = router
