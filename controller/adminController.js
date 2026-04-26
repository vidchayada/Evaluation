const AdminModel = require('../model/adminModel');
const AdminCourseModel = require('../model/adminCourseModel');

const adminController = {
  // GET admin
  showLogin(req, res) {
    res.render('admin/login', { layout: 'layouts/admin' });
  },

  // POST admin/login
  async login(req, res) {
    try {
      const { username, password } = req.body;
      const admin = await AdminModel.findByUsername(username);
      if (!admin) {
        req.flash('error', 'ไม่พบบัญชีผู้ใช้นี้');
        return res.redirect('/admin');
      }
      const valid = await AdminModel.verifyPassword(password, admin.password);
      if (!valid) {
        req.flash('error', 'รหัสผ่านไม่ถูกต้อง');
        return res.redirect('/admin');
      }
      req.session.adminId = admin.id;
      req.session.adminUsername = admin.username;
      res.redirect('/admin/courses');
    } catch (err) {
      console.error(err);
      req.flash('error', 'เกิดข้อผิดพลาด');
      res.redirect('/admin');
    }
  },

  // GET admin/logout
  logout(req, res) {
    req.session.adminId = null;
    req.session.adminUsername = null;
    res.redirect('/admin');
  },

  // GET admin/courses
  async showCourses(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    const courses = await AdminCourseModel.getAllCourses();
    res.render('admin/courses', {
      layout: 'layouts/admin',
      courses,
      username: req.session.adminUsername,
    });
  },

  // POST admin/courses/create
  async createCourse(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    try {
      const { course_name, teacher_name, section_count, activities } = req.body;
      const files = req.files || {};

      const sectionCount = Number(section_count) || 1;
      const sections = [];

      for (let i = 0; i < sectionCount; i++) {
        const studentFile = files[`student_file_${i}`]?.[0];
        const actList = [];
        const actNames = Array.isArray(activities?.[i])
          ? activities[i] : [activities?.[i]].filter(Boolean);

        for (let j = 0; j < actNames.length; j++) {
          const criteriaFile = files[`criteria_file_${i}_${j}`]?.[0];
          actList.push({
            name: actNames[j],
            criteriaFilePath: criteriaFile?.path || null,
          });
        }

        sections.push({
          studentFilePath: studentFile?.path || null,
          activities: actList,
        });
      }

      await AdminCourseModel.createCourse({
        name: course_name,
        teacher_name,
        sections,
      });

      req.flash('success', 'สร้าง Course สำเร็จ');
      res.redirect('/admin/courses');
    } catch (err) {
      console.error(err);
      req.flash('error', 'เกิดข้อผิดพลาด: ' + err.message);
      res.redirect('/admin/courses');
    }
  },

  // POST admin/courses/delete
  async deleteCourse(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    await AdminCourseModel.deleteCourse(req.body.course_id);
    res.redirect('/admin/courses');
  },

  // GET admin/courses/:id/edit
  async showEditCourse(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    const course = await AdminCourseModel.getCourseById(req.params.id);
    const sections = await AdminCourseModel.getSectionsByCourse(req.params.id);
    const allActivities = await AdminCourseModel.getAllActivities();
    res.render('admin/editCourse', {
      layout: 'layouts/admin',
      course, sections, allActivities,
      username: req.session.adminUsername,
    });
  },

  // POST admin/courses/:id/update
  async updateCourse(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    try {
      const { course_name, teacher_name } = req.body;
      await AdminCourseModel.updateCourse({
        id: req.params.id,
        name: course_name,
        teacher_name,
      });
      req.flash('success', 'แก้ไข Course สำเร็จ');
      res.redirect('/admin/courses');
    } catch (err) {
      console.error(err);
      req.flash('error', 'เกิดข้อผิดพลาด');
      res.redirect('/admin/courses');
    }
  },
};

module.exports = adminController;