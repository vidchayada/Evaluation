const express = require('express');
const router = express.Router();
const authController = require('../controller/auth-controller');

router.get('/', authController.showIndex);
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.get('/dashboard', authController.dashboard);

module.exports = router;