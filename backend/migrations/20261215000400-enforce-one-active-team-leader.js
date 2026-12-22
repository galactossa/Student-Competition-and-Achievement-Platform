'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      UPDATE team_members AS member
      INNER JOIN teams AS team ON team.id = member.team_id
      INNER JOIN team_members AS canonical
        ON canonical.team_id = team.id
        AND canonical.user_id = team.leader_id
        AND canonical.status = 'active'
      SET member.role = CASE
        WHEN member.user_id = team.leader_id THEN 'leader'
        ELSE 'member'
      END
      WHERE member.status = 'active'
    `);
  },

  async down() {}
};
