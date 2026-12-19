const express = require("express")
const { authMiddleware, systemAuthMiddleware } = require("../middleware/auth.middleware")
const { createAccountcontroller ,getAllAccountsController,getAccountBalanceController,getAllAccountsForSystemController,deleteAccountController,deleteAccountForSystemController} = require("../controllers/account.controlller")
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

router.get("/system/all", systemAuthMiddleware, getAllAccountsForSystemController)
router.delete("/system/:id", systemAuthMiddleware, deleteAccountForSystemController)

/**
 * get /api/accounts/balance/:id
 * @description Get the balance of a specific account for the authenticated user
 * @access Private
 */
router.get("/balance/:id", authMiddleware, getAccountBalanceController);
router.delete("/:id", authMiddleware, deleteAccountController);

module.exports = router
