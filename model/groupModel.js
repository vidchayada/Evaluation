const db = require('../config/db');

const GroupModel = {
  async findStudent(studentId, sectionId) {
    const [rows] = await db.query(
      'SELECT * FROM students WHERE student_id = ? AND section_id = ?',
      [studentId, sectionId]
    );
    return rows[0] || null;
  },

  async getStudentsBySection(sectionId) {
    const [rows] = await db.query(
      'SELECT * FROM students WHERE section_id = ? ORDER BY full_name',
      [sectionId]
    );
    return rows;
  },

  async findGroupByStudent(studentDbId, sectionId, activityId) {
    const [rows] = await db.query(
      'SELECT g.* FROM `groups` g JOIN group_members gm ON gm.group_id = g.id WHERE gm.student_id = ? AND g.section_id = ? AND g.activity_id = ?',
      [studentDbId, sectionId, activityId]
    );
    return rows[0] || null;
  },

  async getMembersByGroup(groupId) {
    const [rows] = await db.query(
      `SELECT s.* FROM students s
       JOIN group_members gm ON gm.student_id = s.id
       WHERE gm.group_id = ?`,
      [groupId]
    );
    return rows;
  },

  async createGroup({ name, sectionId, activityId, createdBy, memberStudentIds }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query(
        'INSERT INTO `groups` (name, section_id, activity_id, created_by) VALUES (?, ?, ?, ?)',
        [name, sectionId, activityId, createdBy]
      );
      const groupId = result.insertId;
      for (const sid of memberStudentIds) {
        await conn.query(
          'INSERT INTO group_members (group_id, student_id) VALUES (?, ?)',
          [groupId, sid]
        );
      }
      await conn.commit();
      return groupId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateGroup({ groupId, name, memberStudentIds }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('UPDATE `groups` SET name = ? WHERE id = ?', [name, groupId]);
      await conn.query('DELETE FROM group_members WHERE group_id = ?', [groupId]);
      for (const sid of memberStudentIds) {
        await conn.query(
          'INSERT INTO group_members (group_id, student_id) VALUES (?, ?)',
          [groupId, sid]
        );
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findGroupById(groupId) {
    const [rows] = await db.query('SELECT * FROM `groups` WHERE id = ?', [groupId]);
    return rows[0] || null;
  },

};

module.exports = GroupModel;