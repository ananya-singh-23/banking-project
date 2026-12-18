const express = require("express")
const { authMiddleware } = require("../middleware/auth.middleware")
const { createAccountcontroller } = require("../controllers/account.controlller")
const router=express.Router()


/**
 * -POST /api/accounts
 * @description Create a new account for the authenticated user
 * @access Private
 */
router.post("/",authMiddleware,createAccountcontroller)

module.exports=router
