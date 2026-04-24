const UserModel = require('../model/userModel');
const CourseModel = require('../model/courseModel');
const CMU_EMAIL_DOMAIN = '@cmu.ac.th';

const authController = {
  // GET
  showIndex(req, res) {
    res.render('student/index', { title: 'Student Evaluation' });
  },
  // POST signup
  async signup(req, res) {
    const { username, email, password } = req.body;

    if (!email.endsWith(CMU_EMAIL_DOMAIN)) {
      req.flash('error', `กรุณาใช้ ${CMU_EMAIL_DOMAIN} เท่านั้น`);
      return res.redirect('/#signup');
    }

    const existingUser = await UserModel.findByUsername(username);
    if (existingUser) {
      req.flash('error', 'Username นี้ถูกใช้ไปแล้ว');
      return res.redirect('/#signup');
    }

    const existingEmail = await UserModel.findByEmail(email);
    if (existingEmail) {
      req.flash('error', 'Email นี้ถูกใช้ไปแล้ว');
      return res.redirect('/#signup');
    }

    await UserModel.create({ username, email, password });
    req.flash('success', 'สร้างบัญชีสำเร็จ กรุณา Log in ต่อ');
    res.redirect('/#login');
  },

  // POST login
  async login(req, res) {
    const { username, password } = req.body;

    const user = await UserModel.findByUsername(username);
    if (!user) {
      req.flash('error', 'ไม่พบบัญชีผู้ใช้นี้ กรุณา Sign up');
      return res.redirect('/#login');
    }

    const valid = await UserModel.verifyPassword(password, user.password);
    if (!valid) {
      req.flash('error', 'รหัสผ่านไม่ถูกต้อง');
      return res.redirect('/#login');
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    res.redirect('/select');
  },

  // GET logout
    logout(req, res) {
    req.session.destroy();
    res.redirect('/');
  },

  // GET select
  async showSelect(req, res) {
    if (!req.session.userId) return res.redirect('/');
    try {
      const courses = await CourseModel.getAllCourses();
      const activities = await CourseModel.getAllActivities();

      const selectedCourseId = req.query.course_id || null;
      let sections = [];
      if (selectedCourseId) {
        sections = await CourseModel.getSectionsByCourse(selectedCourseId);
      }

      res.render('student/select', {
        username: req.session.username,
        courses,
        sections,
        activities,
        selectedCourseId,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/');
    }
  },

};

module.exports = authController;