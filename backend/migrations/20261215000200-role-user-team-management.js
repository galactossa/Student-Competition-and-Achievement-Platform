'use strict';

const userRoles = [
  'super_admin',
  'admin_pka',
  'mahasiswa',
  'verifier',
  'pimpinan',
  'prodi',
  'pembina',
  'competition_organizer'
];

function enumValues(values) {
  return values.map((value) => `'${value}'`).join(', ');
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;
    const [duplicateNames] = await queryInterface.sequelize.query(
      `SELECT competition_id, name, COUNT(*) AS jumlah
       FROM teams
       GROUP BY competition_id, name
       HAVING COUNT(*) > 1
       LIMIT 10`
    );
    if (duplicateNames.length > 0) {
      const duplicates = duplicateNames.map(({ competition_id, name }) => `${competition_id}:${name}`).join(', ');
      throw new Error(`Nama tim duplikat dalam kompetisi yang sama: ${duplicates}. Perbaiki data sebelum mengulang migrasi.`);
    }

    await queryInterface.sequelize.query(
      `ALTER TABLE \`users\` MODIFY \`role\` ENUM(${enumValues(userRoles)}) NOT NULL DEFAULT 'mahasiswa'`
    );
    await queryInterface.addColumn('users', 'nidn', {
      type: DataTypes.STRING(30),
      allowNull: true
    });
    await queryInterface.addColumn('users', 'nip', {
      type: DataTypes.STRING(30),
      allowNull: true
    });
    await queryInterface.addColumn('users', 'program_studi', {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    await queryInterface.addColumn('users', 'jabatan', {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    await queryInterface.addColumn('teams', 'description', {
      type: DataTypes.TEXT,
      allowNull: true
    });
    await queryInterface.addColumn('teams', 'logo_url', {
      type: DataTypes.STRING(255),
      allowNull: true
    });

    await queryInterface.addIndex('teams', ['competition_id', 'name'], {
      name: 'teams_competition_name_unique',
      unique: true
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('teams', 'teams_competition_name_unique');
    await queryInterface.removeColumn('teams', 'logo_url');
    await queryInterface.removeColumn('teams', 'description');
    await queryInterface.removeColumn('users', 'jabatan');
    await queryInterface.removeColumn('users', 'program_studi');
    await queryInterface.removeColumn('users', 'nip');
    await queryInterface.removeColumn('users', 'nidn');
    await queryInterface.sequelize.query(
      "UPDATE users SET role = 'mahasiswa' WHERE role IN ('pembina', 'competition_organizer')"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` MODIFY `role` ENUM('super_admin', 'admin_pka', 'mahasiswa', 'verifier', 'pimpinan', 'prodi') NOT NULL DEFAULT 'mahasiswa'"
    );
  }
};
