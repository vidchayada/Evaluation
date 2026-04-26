const express = require('express');
const router = express.Router();
const adminController = require('../controller/adminController');
const upload = require('../middleware/upload');

// fields for containing multiple files
const uploadFields = upload.fields([
  { name: 'student_file_0' }, { name: 'student_file_1' },
  { name: 'student_file_2' }, { name: 'student_file_3' },
  { name: 'student_file_4' },
  { name: 'criteria_file_0_0' }, { name: 'criteria_file_0_1' },
  { name: 'criteria_file_0_2' }, { name: 'criteria_file_1_0' },
  { name: 'criteria_file_1_1' }, { name: 'criteria_file_2_0' },
]);

router.get('/', adminController.showLogin);
router.post('/login', adminController.login);
router.get('/logout', adminController.logout);
router.get('/courses', adminController.showCourses);
router.post('/courses/create', uploadFields, adminController.createCourse);
router.post('/courses/delete', adminController.deleteCourse);
router.get('/courses/:id/edit', adminController.showEditCourse);
router.post('/courses/:id/update', uploadFields, adminController.updateCourse);

module.exports = router;