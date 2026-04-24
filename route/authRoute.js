const express = require('express');
const router = express.Router();
const authController = require('../controller/authController');

router.get('/', authController.showIndex);
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.get('/select', authController.showSelect);

module.exports = router;