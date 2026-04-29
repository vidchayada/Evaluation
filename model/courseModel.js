const db = require('../config/db');

const CourseModel = {
  async getAllCourses() {
    const [rows] = await db.query('SELECT * FROM courses ORDER BY code');
    return rows;
  },

  async getSectionsByCourse(courseId) {
    const [rows] = await db.query(
      'SELECT * FROM sections WHERE course_id = ? ORDER BY number',
      [courseId]
    );
    return rows;
  },

  async getAllActivities() {
    const [rows] = await db.query('SELECT * FROM activities ORDER BY name');
    return rows;
  },

  async getActivitiesBySection(sectionId) {
    const [rows] = await db.query(
      `SELECT a.* FROM activities a
      JOIN section_activities sa ON sa.activity_id = a.id
      WHERE sa.section_id = ?
      ORDER BY a.id`,
      [sectionId]
    );
    return rows;
  },
};

module.exports = CourseModel;