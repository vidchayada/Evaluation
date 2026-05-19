const db = require('../config/db');
const AdminModel = require('../model/adminModel');
const AdminCourseModel = require('../model/adminCourseModel');
const AdminScoreModel = require('../model/adminScoreModel');
const AdminStudentModel = require('../model/adminStudentModel');
const XLSX = require('xlsx');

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
      const files = {};
      if (req.files) {
        req.files.forEach(f => {
          if (!files[f.fieldname]) files[f.fieldname] = [];
          files[f.fieldname].push(f);
        });
      }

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
    try {
      await AdminCourseModel.deleteCourseWithAll(req.body.course_id);
      req.flash('success', 'ลบ Course สำเร็จ');
      res.redirect('/admin/courses');
    } catch (err) {
      console.error(err);
      req.flash('error', 'เกิดข้อผิดพลาด: ' + err.message);
      res.redirect('/admin/courses');
    }
  },

  // GET admin/courses/:id/edit
  async showEditCourse(req, res) {
    if (!req.session.adminId) return res.redirect('/admin');
    try {
      const course = await AdminCourseModel.getCourseById(req.params.id);
      const sections = await AdminCourseModel.getSectionsByCourse(req.params.id);

      const sectionActivities = {};
      for (const sec of sections) {
        sectionActivities[sec.id] = await AdminCourseModel.getActivitiesBySection(sec.id);
      }

      res.render('admin/editCourse', {
        layout: 'layouts/admin',
        course, sections, sectionActivities,
        username: req.session.adminUsername,
      });
    } catch (err) {
      console.error(err);
      res.redirect('/admin/courses');
    }
  },

  // POST admin/courses/:id/update
  async updateCourse(req, res) {
    console.log('=== updateCourse body ===');
    console.log(JSON.stringify(req.body, null, 2));
    console.log('=== files ===');
    console.log(req.files);
    if (!req.session.adminId) return res.redirect('/admin');
    try {
      const courseId = req.params.id;
      const { course_name, teacher_name,
              delete_section_ids, delete_activity_ids,
              existing_section_ids, new_section_indices,
              new_activities, criteria_reupload } = req.body;
      const files = {};
      if (req.files) {
        req.files.forEach(f => {
          if (!files[f.fieldname]) files[f.fieldname] = [];
          files[f.fieldname].push(f);
        });
      }

      await AdminCourseModel.updateCourse({
        id: courseId, name: course_name, teacher_name
      });

      if (delete_section_ids) {
        const ids = Array.isArray(delete_section_ids)
          ? delete_section_ids : [delete_section_ids];
        for (const sid of ids) {
          const [groups] = await db.query(
            'SELECT id FROM `groups` WHERE section_id = ?', [sid]
          );
          for (const g of groups) {
            await db.query('DELETE FROM evaluations WHERE group_id = ?', [g.id]);
            await db.query('DELETE FROM group_members WHERE group_id = ?', [g.id]);
          }
          await db.query('DELETE FROM `groups` WHERE section_id = ?', [sid]);
          await AdminCourseModel.deleteSectionById(sid);
        }
      }

      if (delete_activity_ids) {
        const ids = Array.isArray(delete_activity_ids)
          ? delete_activity_ids : [delete_activity_ids];
        for (const aid of ids) {
          const [rows] = await db.query(
            'SELECT section_id FROM section_activities WHERE activity_id = ?', [aid]
          );
          if (rows.length > 0) {
            const sid = rows[0].section_id;
            const [groups] = await db.query(
              'SELECT id FROM `groups` WHERE section_id = ? AND activity_id = ?', [sid, aid]
            );
            for (const g of groups) {
              await db.query('DELETE FROM evaluations WHERE group_id = ?', [g.id]);
              await db.query('DELETE FROM group_members WHERE group_id = ?', [g.id]);
            }
            await db.query(
              'DELETE FROM `groups` WHERE section_id = ? AND activity_id = ?', [sid, aid]
            );
            await AdminCourseModel.deleteActivityFromSection(sid, aid);
          }
        }
      }

      if (existing_section_ids) {
        const sids = Array.isArray(existing_section_ids)
          ? existing_section_ids : [existing_section_ids];
        for (let i = 0; i < sids.length; i++) {
          const sid = sids[i];
          const studentFile = files[`student_file_${i}`]?.[0];
          if (studentFile) {
            await AdminCourseModel.reuploadStudents(sid, studentFile.path);
          }
        }
      }

      if (criteria_reupload) {
        for (const [secId, acts] of Object.entries(criteria_reupload)) {
          for (const [actId, _] of Object.entries(acts)) {
            const fileKey = `criteria_file_${secId}_${actId}`;
            const criteriaFile = files[fileKey]?.[0];
            if (criteriaFile) {
              await AdminCourseModel.reuploadCriteria(actId, secId, criteriaFile.path);
            }
          }
        }
      }

      if (existing_section_ids) {
        const sids = Array.isArray(existing_section_ids)
          ? existing_section_ids : [existing_section_ids];
        for (let i = 0; i < sids.length; i++) {
          const sid = sids[i];
          const sectionActs = await AdminCourseModel.getActivitiesBySection(sid);
          for (const act of sectionActs) {
            const fileKey = `criteria_reupload_${sid}_${act.id}`;
            const criteriaFile = files[fileKey]?.[0];
            if (criteriaFile) {
              await AdminCourseModel.reuploadCriteria(act.id, sid, criteriaFile.path);
            }
          }
        }
      }

      if (req.body.delete_criteria) {
        for (const [secId, acts] of Object.entries(req.body.delete_criteria)) {
          for (const [actId, shouldDelete] of Object.entries(acts)) {
            if (shouldDelete === '1') {
              const fileKey = `criteria_reupload_${secId}_${actId}`;
              const newFile = files[fileKey]?.[0];
              if (newFile) {
                await AdminCourseModel.reuploadCriteria(
                  parseInt(actId), parseInt(secId), newFile.path
                );
              }
            }
          }
        }
      }

      const sections = await AdminCourseModel.getSectionsByCourse(courseId);
      const nextSectionNum = sections.length + 1;

      if (new_section_indices) {
        const indices = Array.isArray(new_section_indices)
          ? new_section_indices : [new_section_indices];
        for (let k = 0; k < indices.length; k++) {
          const idx = indices[k];
          const studentFile = files[`student_file_${idx}`]?.[0];
          const newSectionId = await AdminCourseModel.addSection(
            courseId, nextSectionNum + k, studentFile?.path || null
          );

          const actNames = new_activities?.[idx];
          if (actNames) {
            const names = Array.isArray(actNames) ? actNames : [actNames];
            for (let j = 0; j < names.length; j++) {
              const criteriaFile = files[`criteria_file_new_${idx}_${j}`]?.[0];
              await AdminCourseModel.addActivityToSection(
                newSectionId, names[j], criteriaFile?.path || null
              );
            }
          }
        }
      }

      if (existing_section_ids && new_activities) {
        const sids = Array.isArray(existing_section_ids)
          ? existing_section_ids : [existing_section_ids];
        for (let i = 0; i < sids.length; i++) {
          const actNames = new_activities[i];
          if (!actNames) continue;
          const names = Array.isArray(actNames) ? actNames : [actNames];
          for (let j = 0; j < names.length; j++) {
            const criteriaFile = files[`criteria_file_new_${i}_${j}`]?.[0];
            await AdminCourseModel.addActivityToSection(
              sids[i], names[j], criteriaFile?.path || null
            );
          }
        }
      }

      await AdminCourseModel.renumberSections(courseId);
      req.flash('success', 'แก้ไข Course สำเร็จ');
      res.redirect('/admin/courses');
    } catch (err) {
      console.error(err);
      req.flash('error', 'เกิดข้อผิดพลาด: ' + err.message);
      res.redirect(`/admin/courses/${req.params.id}/edit`);
    }
  },

// GET admin/scores
async showScores(req, res) {
  if (!req.session.adminId) return res.redirect('/admin');
  try {
    const courses = await AdminCourseModel.getAllCourses();
    const selectedCourseId = req.query.course_id || (courses[0]?.id || null);
    const sections = selectedCourseId
      ? await AdminCourseModel.getSectionsByCourse(selectedCourseId)
      : [];
    const selectedSectionId = req.query.section_id || (sections[0]?.id || null);

    let activities = [];
    let students = [];

    if (selectedSectionId) {
      activities = await AdminScoreModel.getActivitiesBySection(selectedSectionId);
      const activityIds = activities.map(a => a.id);
      students = await AdminScoreModel.getScoresBySectionAndActivity(
        selectedSectionId, activityIds
      );
    }

    res.render('admin/scores', {
      layout: 'layouts/admin',
      username: req.session.adminUsername,
      courses, sections, activities, students,
      selectedCourseId, selectedSectionId,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/admin/courses');
  }
},

// GET admin/scores/export
async exportScores(req, res) {
  if (!req.session.adminId) return res.redirect('/admin');
  try {
    const { course_id, section_id } = req.query;
    const activities = await AdminScoreModel.getActivitiesBySection(section_id);
    const activityIds = activities.map(a => a.id);
    const students = await AdminScoreModel.getScoresBySectionAndActivity(
      section_id, activityIds
    );

    const wb = XLSX.utils.book_new();

    const header = ['Student ID', 'Full Name', 'Group'];
    for (const act of activities) header.push(act.name + ' (total score)');
    header.push('Average Score');

    const rows = [header];
    for (const stu of students) {
      const row = [stu.student_id, stu.full_name, stu.group_name || 'none'];
      for (const act of activities) {
        row.push(stu.scores[act.id] !== undefined ? stu.scores[act.id] : 'none');
      }
      row.push(stu.average !== null ? stu.average : 'none');
      rows.push(row);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Scores');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=scores.xlsx');
    res.setHeader('Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.redirect('/admin/scores');
  }
},

// GET admin/students
async showStudents(req, res) {
  if (!req.session.adminId) return res.redirect('/admin');
  try {
    const students = await AdminStudentModel.getAllStudents();
    res.render('admin/students', {
      layout: 'layouts/admin',
      username: req.session.adminUsername,
      students,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/admin/courses');
  }
},

// POST admin/students/delete
async deleteStudent(req, res) {
  if (!req.session.adminId) return res.redirect('/admin');
  const { student_id, course_id, section_id } = req.body;
  await AdminStudentModel.deleteStudent(student_id);
  res.redirect(`/admin/students?course_id=${course_id}&section_id=${section_id}`);
},

// POST admin/students/delete-all
async deleteAllStudents(req, res) {
  if (!req.session.adminId) return res.redirect('/admin');
  await AdminStudentModel.deleteAllStudents();
  res.redirect('/admin/students');
},

};

module.exports = adminController;