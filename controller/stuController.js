const db = require('../config/db');
const UserModel = require('../model/userModel');
const CourseModel = require('../model/courseModel');
const GroupModel = require('../model/groupModel');
const EvaluationModel = require('../model/evaluationModel');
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
    req.session.userId = null;
    req.session.username = null;
    req.session.context = null;
    res.redirect('/');
  },

  // GET select
  async showSelect(req, res) {
    if (!req.session.userId) return res.redirect('/');
    try {
      const courses = await CourseModel.getAllCourses();
      const selectedCourseId = req.query.course_id || null;
      let sections = [];
      let activities = [];
      let selectedSectionId = req.query.section_id || null;

      if (selectedCourseId) {
        sections = await CourseModel.getSectionsByCourse(selectedCourseId);
        
        if (!selectedSectionId && sections.length > 0) {
          selectedSectionId = sections[0].id;
        }

        if (selectedSectionId) {
          activities = await CourseModel.getActivitiesBySection(selectedSectionId);
        }
      }

      res.render('student/select', {
        username: req.session.username,
        courses, sections, activities,
        selectedCourseId,
        selectedSectionId,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/');
    }
  },

  // POST select
  async confirmSelect(req, res) {
    if (!req.session.userId) return res.redirect('/');
    try {
      const { course_id, section_id, activity_id } = req.body;

      const [courseRows] = await db.query('SELECT code, name FROM courses WHERE id = ?', [course_id]);
      const [sectionRows] = await db.query('SELECT number FROM sections WHERE id = ?', [section_id]);
      const [activityRows] = await db.query('SELECT name FROM activities WHERE id = ?', [activity_id]);

      req.session.context = {
        course_id, section_id, activity_id,
        course_name: courseRows[0] ? `${courseRows[0].code} ${courseRows[0].name}` : `Course ${course_id}`,
        section_name: sectionRows[0] ? `Section ${sectionRows[0].number}` : `Section ${section_id}`,
        activity_name: activityRows[0] ? activityRows[0].name : `Activity ${activity_id}`,
      };

      res.redirect('/group');
    } catch (err) {
      console.error(err);
      res.redirect('/select');
    }
  },

  // GET group
  async showGroup(req, res) {
    if (!req.session.userId) return res.redirect('/');
    const { course_id, section_id, activity_id } = req.session.context || {};
    if (!section_id || !activity_id) return res.redirect('/select');

    try {
      const student = await GroupModel.findStudent(req.session.username, section_id);
      if (!student) {
        return res.render('student/group', {
          mode: 'norecord',
          message: 'ไม่พบรหัสนักศึกษาของคุณในรายชื่อ section นี้',
          group: null, members: [], allStudents: [], context: req.session.context,
        });
      }

      const group = await GroupModel.findGroupByStudent(student.id, section_id, activity_id);

      if (!group) {
        const allStudents = await GroupModel.getStudentsBySection(section_id);
        return res.render('student/group', {
          mode: 'create',
          group: null, members: [],
          allStudents,
          student,
          context: req.session.context,
        });
      }

      const members = await GroupModel.getMembersByGroup(group.id);
      return res.render('student/group', {
        mode: 'show',
        group, members,
        allStudents: [],
        student,
        context: req.session.context,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/select');
    }
  },

  // GET group/edit
  async editGroup(req, res) {
    if (!req.session.userId) return res.redirect('/');
    const { section_id, activity_id } = req.session.context || {};

    try {
      const student = await GroupModel.findStudent(req.session.username, section_id);
      const group = await GroupModel.findGroupByStudent(student.id, section_id, activity_id);
      const members = await GroupModel.getMembersByGroup(group.id);
      const allStudents = await GroupModel.getStudentsBySection(section_id);

      res.render('student/group', {
        mode: 'edit',
        group, members, allStudents, student,
        context: req.session.context,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/group');
    }
  },

  // POST group/create
  async createGroup(req, res) {
    if (!req.session.userId) return res.redirect('/');
    const { section_id, activity_id } = req.session.context || {};
    const { group_name, member_ids } = req.body;

    try {
      const student = await GroupModel.findStudent(req.session.username, section_id);
      const ids = Array.isArray(member_ids) ? member_ids.map(Number) : [Number(member_ids)];

      await GroupModel.createGroup({
        name: group_name,
        sectionId: section_id,
        activityId: activity_id,
        createdBy: req.session.userId,
        memberStudentIds: ids,
      });
      res.redirect('/group');
    } catch (err) {
      console.error(err);
      res.redirect('/group');
    }
  },

  // POST group/update
  async updateGroup(req, res) {
    if (!req.session.userId) return res.redirect('/');
    const { section_id, activity_id } = req.session.context || {};
    const { group_id, group_name, member_ids } = req.body;

    try {
      const ids = Array.isArray(member_ids) ? member_ids.map(Number) : [Number(member_ids)];
      await GroupModel.updateGroup({
        groupId: Number(group_id),
        name: group_name,
        memberStudentIds: ids,
      });
      res.redirect('/group');
    } catch (err) {
      console.error(err);
      res.redirect('/group');
    }
  },

  // GET evaluation
  async showEvaluation(req, res) {
    if (!req.session.userId) return res.redirect('/');
    const { section_id, activity_id } = req.session.context || {};
    if (!section_id || !activity_id) return res.redirect('/select');

    try {
      const student = await GroupModel.findStudent(req.session.username, section_id);
      const group = await GroupModel.findGroupByStudent(student.id, section_id, activity_id);
      if (!group) return res.redirect('/group');

      const members = await GroupModel.getMembersByGroup(group.id);
      const criteria = await EvaluationModel.getCriteriaByActivity(activity_id, section_id);
      const alreadyEvaluated = await EvaluationModel.hasEvaluated(req.session.userId, group.id);

      const scoreLevelsByCriteria = {};
      for (const c of criteria) {
        scoreLevelsByCriteria[c.id] = await EvaluationModel.getScoreLevelsByCriteria(c.id);
      }

      res.render('student/evaluation', {
        members, criteria, scoreLevelsByCriteria, group,
        alreadyEvaluated,
        context: req.session.context,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/group');
    }
  },

  // POST evaluation
  async submitEvaluation(req, res) {
  if (!req.session.userId) return res.redirect('/');
  try {
    const { group_id } = req.body;

    const records = [];
    for (const key of Object.keys(req.body)) {
      if (!key.startsWith('score_')) continue;
      const parts = key.split('_');
      if (parts.length !== 3) continue;
      const evaluatedStudentId = Number(parts[1]);
      const criteriaId = parts[2];
      if (criteriaId === 'participate') continue;
      records.push({
        evaluatorId: req.session.userId,
        groupId: Number(group_id),
        evaluatedStudentId,
        criteriaId: Number(criteriaId),
        scoreLevelId: Number(req.body[key]),
      });
    }

    await EvaluationModel.saveEvaluations(records);
    res.redirect('/evaluation/success');
  } catch (err) {
    console.error(err);
    res.redirect('/evaluation');
  }
},

  // GET evaluation/success
  showSuccess(req, res) {
    if (!req.session.userId) return res.redirect('/');
    res.render('student/success');
  },

};

module.exports = authController;