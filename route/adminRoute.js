const express = require('express');
const router = express.Router();
const adminController = require('../controller/adminController');
const upload = require('../middleware/upload');
const uploadAny = upload.any();


// fields for containing multiple files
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
router.get('/courses', adminController.showCourses);
router.post('/courses/create', uploadAny, adminController.createCourse);
router.post('/courses/delete', adminController.deleteCourse);
router.get('/courses/:id/edit', adminController.showEditCourse);
router.post('/courses/:id/update', uploadAny, adminController.updateCourse);
router.get('/scores', adminController.showScores);
router.get('/scores/export', adminController.exportScores);
router.get('/students', adminController.showStudents);
router.post('/students/delete', adminController.deleteStudent);
router.post('/students/delete-all', adminController.deleteAllStudents);

module.exports = router;