const { Achievement, Competition, CompetitionCategory, Student, User } = require('../models');

async function getAnalytics() {
  const achievements = await Achievement.findAll({
    where: { status: 'verified' },
    attributes: ['id', 'user_id', 'level', 'date', 'skkm_points'],
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name'],
        include: [{ model: Student, as: 'student', attributes: ['program_studi'] }]
      },
      {
        model: Competition,
        as: 'competition',
        attributes: ['id'],
        include: [{ model: CompetitionCategory, as: 'category', attributes: ['name'] }]
      }
    ]
  });

  const annual = new Map();
  const programs = new Map();
  const categories = new Map();
  const levels = new Map();
  const students = new Map();

  for (const achievement of achievements) {
    const record = achievement.toJSON();
    const year = String(record.date).slice(0, 4);
    const program = record.user?.student?.program_studi || 'Belum diisi';
    const category = record.competition?.category?.name || 'Tanpa kategori';
    const level = record.level || 'Tidak diketahui';
    const points = Number(record.skkm_points) || 0;
    annual.set(year, (annual.get(year) || 0) + 1);
    programs.set(program, (programs.get(program) || 0) + 1);
    categories.set(category, (categories.get(category) || 0) + 1);
    levels.set(level, (levels.get(level) || 0) + 1);

    const student = students.get(record.user_id) || {
      user_id: record.user_id,
      name: record.user?.name || 'Mahasiswa',
      program_studi: program,
      skkm_points: 0,
      verified_achievements: 0
    };
    student.skkm_points += points;
    student.verified_achievements += 1;
    students.set(record.user_id, student);
  }

  const toSeries = (map, label) => [...map.entries()]
    .map(([name, value]) => ({ [label]: name, total: value }))
    .sort((left, right) => right.total - left.total || left[label].localeCompare(right[label], 'id'));
  const allStudents = [...students.values()];
  const ranking = [...allStudents]
    .sort((left, right) => right.skkm_points - left.skkm_points || left.name.localeCompare(right.name, 'id'))
    .slice(0, 20);

  return {
    totals: {
      verified_achievements: achievements.length,
      student_count: students.size,
      total_skkm_points: allStudents.reduce((sum, student) => sum + student.skkm_points, 0)
    },
    by_year: toSeries(annual, 'year').sort((left, right) => left.year.localeCompare(right.year)),
    by_program: toSeries(programs, 'program_studi'),
    by_category: toSeries(categories, 'category'),
    by_level: toSeries(levels, 'level'),
    student_ranking: ranking
  };
}

module.exports = { getAnalytics };
