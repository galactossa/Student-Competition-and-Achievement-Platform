const express = require('express');
const { z } = require('zod');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const calendarController = require('../controllers/calendarController');

const router = express.Router();
const eventIdSchema = z.object({
  id: z.coerce.number().int().positive('ID event tidak valid.')
});
const createEventSchema = z.object({
  competition_id: z.coerce.number().int().positive('Kompetisi tidak valid.'),
  event_type: z.enum(['registration', 'submission', 'result', 'custom']),
  title: z.string().trim().min(1, 'Judul event wajib diisi.').max(150),
  event_date: z.coerce.date(),
  notes: z.string().trim().max(2000).optional().nullable()
});

router.use(auth, role('mahasiswa'));
router.get('/events', calendarController.listEvents);
router.get('/competitions', calendarController.listCompetitions);
router.post('/events', validate(createEventSchema), calendarController.createEvent);
router.delete('/events/:id', validate(eventIdSchema, 'params'), calendarController.removeEvent);

module.exports = router;
