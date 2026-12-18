const express = require('express');
const authController = require('../controllers/auth.controller');
const router = express.Router();

/*POST /api/auth/register*/
router.post('/register', async (req, res) => {
    await authController.userRegisterController(req, res);
});

module.exports = router;