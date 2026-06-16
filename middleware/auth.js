const authMiddleware = {
  requireStudent(req, res, next) {
    if (!req.session.userId) {
      return res.redirect('/');
    }
    next();
  },

  requireAdmin(req, res, next) {
    if (!req.session.adminId) {
      return res.redirect('/admin');
    }
    next();
  },
};

module.exports = authMiddleware;