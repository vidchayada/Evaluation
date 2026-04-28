const db = require('../config/db');

const AdminScoreModel = {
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

  async getScoresBySectionAndActivity(sectionId, activityIds) {
    const [students] = await db.query(
      `SELECT s.id, s.student_id, s.full_name,
              g.name AS group_name
       FROM students s
       LEFT JOIN group_members gm ON gm.student_id = s.id
       LEFT JOIN \`groups\` g ON g.id = gm.group_id AND g.section_id = ? 
       WHERE s.section_id = ?
       ORDER BY s.full_name`,
      [sectionId, sectionId]
    );

    if (activityIds.length === 0) return students.map(s => ({ ...s, scores: {} }));

    const [scoreRows] = await db.query(
      `SELECT e.evaluated_student_id,
              e.group_id,
              g.activity_id,
              SUM(sl.value) AS total_score
      FROM evaluations e
      JOIN \`groups\` g ON g.id = e.group_id
      JOIN score_levels sl ON sl.id = e.score_level_id
      WHERE g.section_id = ? AND g.activity_id IN (?)
      GROUP BY e.evaluated_student_id, e.group_id, g.activity_id`,
      [sectionId, activityIds]
    );

    const scoreMap = {};
    for (const row of scoreRows) {
      if (!scoreMap[row.evaluated_student_id]) scoreMap[row.evaluated_student_id] = {};
      scoreMap[row.evaluated_student_id][row.activity_id] = row.total_score;
    }

    return students.map(s => ({
      ...s,
      scores: scoreMap[s.id] || {},
    }));
  },
};

module.exports = AdminScoreModel;