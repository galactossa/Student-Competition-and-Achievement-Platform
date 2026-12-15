'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('galleries', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      title: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      image_url: { type: Sequelize.STRING(255), allowNull: false },
      competition_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'competitions', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      },
      uploaded_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
    await queryInterface.addIndex('galleries', ['competition_id'], {
      name: 'galleries_competition_id_idx'
    });
    await queryInterface.addIndex('galleries', ['created_at'], {
      name: 'galleries_created_at_idx'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('galleries');
  }
};
