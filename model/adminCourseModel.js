const db = require('../config/db');
const XLSX = require('xlsx');

const AdminCourseModel = {
  async getAllCourses() {
    const [rows] = await db.query(`
      SELECT c.*, COUNT(s.id) AS total_sections
      FROM courses c
      LEFT JOIN sections s ON s.course_id = c.id
      GROUP BY c.id
      ORDER BY c.id
    `);
    return rows;
  },

  async getCourseById(id) {
    const [rows] = await db.query('SELECT * FROM courses WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async getSectionsByCourse(courseId) {
    const [rows] = await db.query(
      'SELECT * FROM sections WHERE course_id = ? ORDER BY number',
      [courseId]
    );
    return rows;
  },

  async getActivitiesBySection(sectionId) {
    const [rows] = await db.query(
      `SELECT a.*, 
      (SELECT COUNT(*) FROM criteria WHERE criteria.activity_id = a.id) > 0 AS has_file
      FROM activities a
      JOIN section_activities sa ON sa.activity_id = a.id
      WHERE sa.section_id = ?`,
      [sectionId]
    );
    return rows;
  },
  async getAllActivities() {
    const [rows] = await db.query('SELECT * FROM activities ORDER BY name');
    return rows;
  },

  async createCourse({ name, teacher_name, sections }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const parts = name.trim().split(' ');
      const code = parts[0] || name;
      const courseName = parts.slice(1).join(' ') || name;

      const [courseResult] = await conn.query(
        'INSERT INTO courses (code, name, teacher_name) VALUES (?, ?, ?)',
        [code, courseName, teacher_name]
      );
      const courseId = courseResult.insertId;

      for (let i = 0; i < sections.length; i++) {
        const sec = sections[i];
        const [secResult] = await conn.query(
          'INSERT INTO sections (course_id, number) VALUES (?, ?)',
          [courseId, i + 1]
        );
        const sectionId = secResult.insertId;

        if (sec.studentFilePath) {
          const students = AdminCourseModel.parseStudentExcel(sec.studentFilePath);
          for (const stu of students) {
            await conn.query(
              'INSERT INTO students (student_id, full_name, section_id) VALUES (?, ?, ?)',
              [stu.student_id, stu.full_name, sectionId]
            );
          }
        }

        for (const act of sec.activities) {
          let [actRows] = await conn.query(
            'SELECT id FROM activities WHERE name = ?', [act.name]
          );
          let activityId;
          if (actRows.length > 0) {
            activityId = actRows[0].id;
          } else {
            const [actResult] = await conn.query(
              'INSERT INTO activities (name) VALUES (?)', [act.name]
            );
            activityId = actResult.insertId;
          }

          await conn.query(
            'INSERT IGNORE INTO section_activities (section_id, activity_id) VALUES (?, ?)',
            [sectionId, activityId]
          );

          if (act.criteriaFilePath) {
            const criteriaList = AdminCourseModel.parseCriteriaExcel(act.criteriaFilePath);
            await conn.query(
              'DELETE FROM criteria WHERE activity_id = ? AND section_id = ?',
              [activityId, sectionId]
            );
            await conn.query(
              'DELETE FROM score_levels WHERE activity_id = ? AND section_id = ?',
              [activityId, sectionId]
            );
            for (const c of criteriaList) {
              const [cResult] = await conn.query(
                'INSERT INTO criteria (name, max_score, activity_id, section_id) VALUES (?, ?, ?, ?)',
                [c.criteria_name, c.max_score || 5, activityId, sectionId]
              );
              const criteriaId = cResult.insertId;
              const max = c.max_score || 5;
              for (let v = 1; v <= max; v++) {
                await conn.query(
                  'INSERT INTO score_levels (label, value, activity_id, criteria_id, section_id) VALUES (?, ?, ?, ?, ?)',
                  [String(v), v, activityId, criteriaId, sectionId]
                );
              }
            }
          }
        }
      }

      await conn.commit();
      return courseId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  parseStudentExcel(filePath) {
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);
    return rows.map(r => ({
      student_id: String(r.student_id || r['Student ID'] || '').trim(),
      full_name: String(r.full_name || r['Full Name'] || '').trim(),
    })).filter(r => r.student_id && r.full_name);
  },

  parseCriteriaExcel(filePath) {
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);
    return rows.map(r => ({
      criteria_name: String(r.criteria_name || r['Criteria Name'] || '').trim(),
      max_score: Number(r.max_score || r['Max Score'] || 5),
    })).filter(r => r.criteria_name);
  },

  async deleteCourse(courseId) {
    await db.query('DELETE FROM courses WHERE id = ?', [courseId]);
  },

  async updateCourse({ id, name, teacher_name }) {
    const parts = name.trim().split(' ');
    const code = parts[0] || name;
    const courseName = parts.slice(1).join(' ') || name;
    await db.query(
      'UPDATE courses SET code = ?, name = ?, teacher_name = ? WHERE id = ?',
      [code, courseName, teacher_name, id]
    );
  },

  async deleteSectionById(sectionId) {
    const [groups] = await db.query(
      'SELECT id FROM `groups` WHERE section_id = ?', [sectionId]
    );
    for (const g of groups) {
      await db.query('DELETE FROM evaluations WHERE group_id = ?', [g.id]);
      await db.query('DELETE FROM group_members WHERE group_id = ?', [g.id]);
    }
    await db.query('DELETE FROM `groups` WHERE section_id = ?', [sectionId]);
    await db.query('DELETE FROM sections WHERE id = ?', [sectionId]);
  },

  async deleteActivityFromSection(sectionId, activityId) {
    await db.query(
      'DELETE FROM section_activities WHERE section_id = ? AND activity_id = ?',
      [sectionId, activityId]
    );
    await db.query('DELETE FROM criteria WHERE activity_id = ?', [activityId]);
    await db.query('DELETE FROM score_levels WHERE activity_id = ?', [activityId]);
  },

  async addSection(courseId, number, studentFilePath) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query(
        'INSERT INTO sections (course_id, number) VALUES (?, ?)',
        [courseId, number]
      );
      const sectionId = result.insertId;
      if (studentFilePath) {
        const students = AdminCourseModel.parseStudentExcel(studentFilePath);
        for (const stu of students) {
          await conn.query(
            'INSERT INTO students (student_id, full_name, section_id) VALUES (?, ?, ?)',
            [stu.student_id, stu.full_name, sectionId]
          );
        }
      }
      await conn.commit();
      return sectionId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async reuploadStudents(sectionId, studentFilePath) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM students WHERE section_id = ?', [sectionId]);
      if (studentFilePath) {
        const students = AdminCourseModel.parseStudentExcel(studentFilePath);
        for (const stu of students) {
          await conn.query(
            'INSERT INTO students (student_id, full_name, section_id) VALUES (?, ?, ?)',
            [stu.student_id, stu.full_name, sectionId]
          );
        }
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async addActivityToSection(sectionId, actName, criteriaFilePath) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      let [actRows] = await conn.query(
        'SELECT id FROM activities WHERE name = ?', [actName]
      );
      let activityId;
      if (actRows.length > 0) {
        activityId = actRows[0].id;
      } else {
        const [actResult] = await conn.query(
          'INSERT INTO activities (name) VALUES (?)', [actName]
        );
        activityId = actResult.insertId;
      }
      await conn.query(
        'INSERT IGNORE INTO section_activities (section_id, activity_id) VALUES (?, ?)',
        [sectionId, activityId]
      );
      if (criteriaFilePath) {
        const criteriaList = AdminCourseModel.parseCriteriaExcel(criteriaFilePath);
        await conn.query(
          'DELETE FROM criteria WHERE activity_id = ? AND section_id = ?',
          [activityId, sectionId]
        );
        await conn.query(
          'DELETE FROM score_levels WHERE activity_id = ? AND section_id = ?',
          [activityId, sectionId]
        );
        for (const c of criteriaList) {
          const [cResult] = await conn.query(
            'INSERT INTO criteria (name, max_score, activity_id, section_id) VALUES (?, ?, ?, ?)',
            [c.criteria_name, c.max_score || 5, activityId, sectionId]
          );
          const criteriaId = cResult.insertId;
          const max = c.max_score || 5;
          for (let v = 1; v <= max; v++) {
            await conn.query(
              'INSERT INTO score_levels (label, value, activity_id, criteria_id, section_id) VALUES (?, ?, ?, ?, ?)',
              [String(v), v, activityId, criteriaId, sectionId]
            );
          }
        }
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async reuploadCriteria(activityId, sectionId, criteriaFilePath) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'DELETE FROM criteria WHERE activity_id = ? AND section_id = ?',
        [activityId, sectionId]
      );
      await conn.query(
        'DELETE FROM score_levels WHERE activity_id = ? AND section_id = ?',
        [activityId, sectionId]
      );
      const criteriaList = AdminCourseModel.parseCriteriaExcel(criteriaFilePath);
      for (const c of criteriaList) {
        const [cResult] = await conn.query(
          'INSERT INTO criteria (name, max_score, activity_id, section_id) VALUES (?, ?, ?, ?)',
          [c.criteria_name, c.max_score || 5, activityId, sectionId]
        );
        const criteriaId = cResult.insertId;
        const max = c.max_score || 5;
        for (let v = 1; v <= max; v++) {
          await conn.query(
            'INSERT INTO score_levels (label, value, activity_id, criteria_id, section_id) VALUES (?, ?, ?, ?, ?)',
            [String(v), v, activityId, criteriaId, sectionId]
          );
        }
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async renumberSections(courseId) {
    const [sections] = await db.query(
      'SELECT id FROM sections WHERE course_id = ? ORDER BY id ASC',
      [courseId]
    );
    for (let i = 0; i < sections.length; i++) {
      await db.query('UPDATE sections SET number = ? WHERE id = ?', [i + 1, sections[i].id]);
    }
  },

async clearEvaluationsByCourse(courseId) {
  const [sections] = await db.query(
    'SELECT id FROM sections WHERE course_id = ?', [courseId]
  );
  for (const sec of sections) {
    const [groups] = await db.query(
      'SELECT id FROM `groups` WHERE section_id = ?', [sec.id]
    );
    for (const g of groups) {
      await db.query('DELETE FROM evaluations WHERE group_id = ?', [g.id]);
      await db.query('DELETE FROM group_members WHERE group_id = ?', [g.id]);
    }
    await db.query('DELETE FROM `groups` WHERE section_id = ?', [sec.id]);
  }
},

async deleteCourseWithAll(courseId) {
  const [sections] = await db.query(
    'SELECT id FROM sections WHERE course_id = ?', [courseId]
  );
  for (const sec of sections) {
    const [groups] = await db.query(
      'SELECT id FROM `groups` WHERE section_id = ?', [sec.id]
    );
    for (const g of groups) {
      await db.query('DELETE FROM evaluations WHERE group_id = ?', [g.id]);
      await db.query('DELETE FROM group_members WHERE group_id = ?', [g.id]);
    }
    await db.query('DELETE FROM `groups` WHERE section_id = ?', [sec.id]);
    await db.query('DELETE FROM score_levels WHERE section_id = ?', [sec.id]);
    await db.query('DELETE FROM criteria WHERE section_id = ?', [sec.id]);
    await db.query('DELETE FROM section_activities WHERE section_id = ?', [sec.id]);
    await db.query('DELETE FROM students WHERE section_id = ?', [sec.id]);
  }
  await db.query('DELETE FROM sections WHERE course_id = ?', [courseId]);
  await db.query('DELETE FROM courses WHERE id = ?', [courseId]);
},

};

module.exports = AdminCourseModel;