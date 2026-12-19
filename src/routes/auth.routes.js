const express = require('express');
const authController = require('../controllers/auth.controller');
const router = express.Router();



/*POST /api/auth/register*/
router.post('/register', async (req, res) => {
    await authController.userRegisterController(req, res);
});



/*POST /api/auth/login*/
router.post('/login', async (req, res) => {
    await authController.userLoginController(req, res);
});

/*POST /api/auth/logout*/
router.post('/logout', async (req, res) => {
    await authController.userlogoutcontroller(req, res);
});
module.exports = router;