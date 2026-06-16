const express = require('express');
const router = express.Router();
const authController = require('../controller/stuController');
const auth = require('../middleware/auth');

router.get('/', authController.showIndex);
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);

router.get('/select', auth.requireStudent, authController.showSelect);
router.post('/select', auth.requireStudent, authController.confirmSelect);
router.get('/group', auth.requireStudent, authController.showGroup);
router.get('/group/edit', auth.requireStudent, authController.editGroup);
router.post('/group/create', auth.requireStudent, authController.createGroup);
router.post('/group/update', auth.requireStudent, authController.updateGroup);
router.get('/evaluation', auth.requireStudent, authController.showEvaluation);
router.post('/evaluation', auth.requireStudent, authController.submitEvaluation);
router.get('/evaluation/success', auth.requireStudent, authController.showSuccess);

module.exports = router;