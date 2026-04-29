const db = require('../config/db');

const AdminStudentModel = {

    //ไม่ใช้แล้ว
  async getStudentsBySection(sectionId) {
    const [rows] = await db.query(
      `SELECT 
        s.id, s.student_id, s.full_name,
        u.email, u.username,
        g.name AS group_name
       FROM students s
       LEFT JOIN users u ON u.username = s.student_id
       LEFT JOIN group_members gm ON gm.student_id = s.id
       LEFT JOIN \`groups\` g ON g.id = gm.group_id AND g.section_id = s.section_id
       WHERE s.section_id = ?
       ORDER BY s.full_name`,
      [sectionId]
    );
    return rows;
  },

  async deleteStudent(studentId) {
    const [stuRows] = await db.query(
        'SELECT student_id FROM students WHERE id = ?', [studentId]
    );
    if (!stuRows[0]) return;

    const username = stuRows[0].student_id;
    const [userRows] = await db.query(
        'SELECT id FROM users WHERE username = ?', [username]
    );
    if (!userRows[0]) return;

    const userId = userRows[0].id;
    await db.query('DELETE FROM evaluations WHERE evaluator_id = ?', [userId]);
    await db.query('DELETE FROM users WHERE id = ?', [userId]);
    },

  async deleteAllBySection(sectionId) {
    const [stuRows] = await db.query(
      'SELECT student_id FROM students WHERE section_id = ?', [sectionId]
    );
    for (const stu of stuRows) {
      await db.query('DELETE FROM users WHERE username = ?', [stu.student_id]);
    }
    await db.query('DELETE FROM students WHERE section_id = ?', [sectionId]);
  },

  async getAllStudents() {
    const [rows] = await db.query(
        `SELECT 
        s.id, s.student_id, s.full_name,
        u.email, u.username, u.plain_password
        FROM (
        SELECT MIN(id) as id, student_id, MIN(full_name) as full_name
        FROM students
        GROUP BY student_id
        ) s
        LEFT JOIN users u ON u.username = s.student_id
        ORDER BY s.full_name`
    );
    return rows;
  },

  async deleteAllStudents() {
    await db.query('DELETE FROM evaluations');
    await db.query('DELETE FROM group_members');
    await db.query('DELETE FROM `groups`');
    await db.query(
        'DELETE FROM users WHERE username IN (SELECT student_id FROM students)'
    );
    await db.query('DELETE FROM students');
    },

};

module.exports = AdminStudentModel;