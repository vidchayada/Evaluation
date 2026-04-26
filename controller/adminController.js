const AdminModel = require('../model/adminModel');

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
      res.redirect('/admin/dashboard');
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

  // GET admin/dashboard
  dashboard(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    res.render('admin/dashboard', {
      layout: 'layouts/admin',
      username: req.session.adminUsername,
    });
  },
};

module.exports = adminController;