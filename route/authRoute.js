const express = require('express');
const router = express.Router();
const authController = require('../controller/authController');

router.get('/', authController.showIndex);
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.get('/select', authController.showSelect);
router.post('/select', authController.confirmSelect);
router.get('/group', authController.showGroup);
router.get('/group/edit', authController.editGroup);
router.post('/group/create', authController.createGroup);
router.post('/group/update', authController.updateGroup);

module.exports = router;