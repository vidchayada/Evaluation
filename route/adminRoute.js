const express = require('express');
const router = express.Router();
const adminController = require('../controller/adminController');

router.get('/', adminController.showLogin);
router.post('/login', adminController.login);
router.get('/logout', adminController.logout);
router.get('/dashboard', adminController.dashboard);

module.exports = router;