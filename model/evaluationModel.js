const db = require('../config/db');

const EvaluationModel = {
  async getCriteriaByActivity(activityId, sectionId) {
    const [rows] = await db.query(
      'SELECT * FROM criteria WHERE activity_id = ? AND section_id = ? ORDER BY id',
      [activityId, sectionId]
    );
    return rows;
  },

  async getScoreLevelsByCriteria(criteriaId) {
    const [rows] = await db.query(
      'SELECT * FROM score_levels WHERE criteria_id = ? ORDER BY value',
      [criteriaId]
    );
    return rows;
  },

  async hasEvaluated(evaluatorId, groupId) {
    const [rows] = await db.query(
      'SELECT id FROM evaluations WHERE evaluator_id = ? AND group_id = ? LIMIT 1',
      [evaluatorId, groupId]
    );
    return rows.length > 0;
  },

  async saveEvaluations(records) {
    // records = [{ evaluatorId, groupId, evaluatedStudentId, criteriaId, scoreLevelId }]
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      for (const r of records) {
        await conn.query(
          `INSERT INTO evaluations 
           (evaluator_id, group_id, evaluated_student_id, criteria_id, score_level_id)
           VALUES (?, ?, ?, ?, ?)`,
          [r.evaluatorId, r.groupId, r.evaluatedStudentId, r.criteriaId, r.scoreLevelId]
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
};

module.exports = EvaluationModel;