const express = require('express');
const router = express.Router();
const adminController = require('../controller/adminController');
const upload = require('../middleware/upload');
const uploadAny = upload.any();
const auth = require('../middleware/auth');



const uploadFields = upload.fields([
  ...Array.from({length: 5}, (_, i) => ({ name: `student_file_${i}` })),
  ...Array.from({length: 5}, (_, i) =>
    Array.from({length: 5}, (_, j) => ({ name: `criteria_file_${i}_${j}` }))
  ).flat(),
  ...Array.from({length: 5}, (_, i) =>
    Array.from({length: 5}, (_, j) => ({ name: `criteria_file_new_${i}_${j}` }))
  ).flat(),
  ...Array.from({length: 5}, (_, i) =>
    Array.from({length: 20}, (_, j) => ({ name: `criteria_reupload_${i}_${j}` }))
  ).flat(),
]);

router.get('/', adminController.showLogin);
router.post('/login', adminController.login);
router.get('/logout', adminController.logout);

router.get('/courses', auth.requireAdmin, adminController.showCourses);
router.post('/courses/create', auth.requireAdmin, uploadAny, adminController.createCourse);
router.post('/courses/delete', auth.requireAdmin, adminController.deleteCourse);
router.get('/courses/:id/edit', auth.requireAdmin, adminController.showEditCourse);
router.post('/courses/:id/update', auth.requireAdmin, uploadAny, adminController.updateCourse);
router.get('/scores', auth.requireAdmin, adminController.showScores);
router.get('/scores/export', auth.requireAdmin, adminController.exportScores);
router.get('/students', auth.requireAdmin, adminController.showStudents);
router.post('/students/delete', auth.requireAdmin, adminController.deleteStudent);
router.post('/students/delete-all', auth.requireAdmin, adminController.deleteAllStudents);

module.exports = router;