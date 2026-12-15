import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Spinner from '../../components/ui/Spinner';
import Textarea from '../../components/ui/Textarea';
import { useCalendarCompetitions, useCalendarEvents, useCreateCalendarEvent, useDeleteCalendarEvent } from '../../hooks/useCalendar';

const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const eventLabels = {
  registration: 'Pendaftaran',
  submission: 'Pengumpulan',
  result: 'Pengumuman hasil',
  custom: 'Personal'
};

function parseDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00`);
  }
  return new Date(value);
}

function dayKey(value) {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function displayDate(value) {
  const date = parseDate(value);
  const options = {
    dateStyle: 'full',
    ...(typeof value === 'string' && value.includes('T') ? { timeStyle: 'short' } : {})
  };
  return Number.isNaN(date.getTime())
    ? 'Tanggal tidak valid'
    : date.toLocaleString('id-ID', options);
}

function getMonthCells(month) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const day = index - firstDay + 1;
    cells.push(day > 0 && day <= daysInMonth ? day : null);
  }
  return cells;
}

export default function StudentCalendarPage() {
  const eventsQuery = useCalendarEvents();
  const competitionsQuery = useCalendarCompetitions();
  const createEvent = useCreateCalendarEvent();
  const deleteEvent = useDeleteCalendarEvent();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [competitionId, setCompetitionId] = useState('');
  const [eventType, setEventType] = useState('custom');
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [notes, setNotes] = useState('');

  const events = eventsQuery.data || [];
  const competitions = competitionsQuery.data || [];
  const cells = useMemo(() => getMonthCells(month), [month]);
  const eventsByDay = useMemo(() => {
    const grouped = new Map();
    events.forEach((event) => {
      const key = dayKey(event.event_date);
      if (!key) return;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(event);
    });
    return grouped;
  }, [events]);
  const duplicateEvent = events.some((event) => (
    Number(event.competition_id) === Number(competitionId) && event.event_type === eventType
  ));

  if (eventsQuery.isPending || competitionsQuery.isPending) {
    return <Spinner label="Memuat kalender kompetisi..." />;
  }
  if (eventsQuery.isError || competitionsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Kalender gagal dimuat.</p>;
  }

  function changeMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function submitEvent(event) {
    event.preventDefault();
    if (!competitionId || !title.trim() || !eventDate || duplicateEvent) return;
    createEvent.mutate({
      competition_id: Number(competitionId),
      event_type: eventType,
      title: title.trim(),
      event_date: new Date(`${eventDate}T12:00:00`).toISOString(),
      notes: notes.trim() || null
    }, {
      onSuccess: () => {
        setTitle('');
        setEventDate('');
        setNotes('');
        setShowForm(false);
      }
    });
  }

  function removeEvent(event) {
    deleteEvent.mutate(event.id, {
      onSuccess: () => {
        setSelectedEvent(null);
      }
    });
  }

  const monthLabel = month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Jadwal Kompetisi</p>
          <h1 className="mt-1 text-2xl font-bold capitalize text-slate-900">Kalender Saya</h1>
          <p className="mt-2 text-sm text-slate-600">Deadline dari kompetisi yang diikuti dan event personal Anda.</p>
        </div>
        <Button type="button" onClick={() => setShowForm((value) => !value)}>
          {showForm ? 'Tutup Form' : 'Tambah Event'}
        </Button>
      </header>

      {showForm && (
        <Card>
          <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submitEvent}>
            <Select label="Kompetisi" name="competition_id" value={competitionId} onChange={(event) => setCompetitionId(event.target.value)} required>
              <option value="">Pilih kompetisi</option>
              {competitions.map((competition) => (
                <option key={competition.id} value={competition.id}>{competition.name}</option>
              ))}
            </Select>
            <Select label="Jenis event" name="event_type" value={eventType} onChange={(event) => setEventType(event.target.value)}>
              {Object.entries(eventLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Tanggal
              <input
                type="date"
                required
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </label>
            <div className="sm:col-span-2">
              <Textarea label="Judul" name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={150} required />
            </div>
            <Textarea label="Catatan (opsional)" name="notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} rows={2} />
            {duplicateEvent && <p role="alert" className="text-sm text-amber-700 sm:col-span-2 lg:col-span-3">Event jenis ini untuk kompetisi tersebut sudah tersedia di kalender.</p>}
            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit" loading={createEvent.isPending} disabled={!competitionId || !title.trim() || !eventDate || duplicateEvent}>
                Simpan Event
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => changeMonth(-1)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            <ChevronLeft size={20} />
          </button>
          <h2 className="text-lg font-bold capitalize text-slate-900">{monthLabel}</h2>
          <button type="button" aria-label="Bulan berikutnya" onClick={() => changeMonth(1)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {weekdays.map((day) => <div key={day} className="py-2 text-center text-xs font-semibold uppercase text-slate-500">{day}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, index) => {
            const date = day ? new Date(month.getFullYear(), month.getMonth(), day) : null;
            const key = date ? dayKey(date) : '';
            const dayEvents = eventsByDay.get(key) || [];
            return (
              <div key={`${month.getMonth()}-${index}`} className={`min-h-24 border-b border-r border-slate-100 p-1.5 sm:min-h-28 ${day ? 'bg-white' : 'bg-slate-50/60'}`}>
                {day && <span className="text-xs font-semibold text-slate-600">{day}</span>}
                <div className="mt-1 space-y-1">
                  {dayEvents.slice(0, 2).map((event) => (
                    <button
                      type="button"
                      key={event.id}
                      onClick={() => setSelectedEvent(event)}
                      title={event.title}
                      className={`block w-full truncate rounded px-1.5 py-1 text-left text-[10px] font-medium sm:text-xs ${event.is_auto ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'}`}
                    >
                      {event.title}
                    </button>
                  ))}
                  {dayEvents.length > 2 && <span className="block px-1 text-[10px] text-slate-500">+{dayEvents.length - 2} event</span>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={() => setSelectedEvent(null)} role="presentation">
          <section aria-labelledby="calendar-event-title" aria-modal="true" className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl" role="dialog" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{eventLabels[selectedEvent.event_type] || 'Event'}</p>
                <h2 id="calendar-event-title" className="mt-1 text-xl font-bold text-slate-900">{selectedEvent.title}</h2>
              </div>
              <button type="button" aria-label="Tutup detail event" onClick={() => setSelectedEvent(null)} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100">×</button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <div><dt className="text-slate-500">Tanggal</dt><dd className="mt-1 font-medium text-slate-800">{displayDate(selectedEvent.event_date)}</dd></div>
              <div><dt className="text-slate-500">Kompetisi</dt><dd className="mt-1 font-medium text-slate-800">{selectedEvent.competition?.name || '—'}</dd></div>
              {selectedEvent.notes && <div><dt className="text-slate-500">Catatan</dt><dd className="mt-1 whitespace-pre-wrap text-slate-700">{selectedEvent.notes}</dd></div>}
            </dl>
            {!selectedEvent.is_auto && (
              <Button type="button" variant="danger" className="mt-6" loading={deleteEvent.isPending} onClick={() => removeEvent(selectedEvent)}>
                <Trash2 size={16} /> Hapus Event
              </Button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
