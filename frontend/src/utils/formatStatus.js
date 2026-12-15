const statusLabels = {
  draft: 'Draf',
  published: 'Dipublikasikan',
  registration_open: 'Pendaftaran Dibuka',
  registration_closed: 'Pendaftaran Ditutup',
  submission: 'Pengumpulan Karya',
  competition: 'Berlangsung',
  result_announced: 'Hasil Diumumkan',
  completed: 'Selesai',
  pending: 'Menunggu',
  pending_approval: 'Menunggu Persetujuan',
  under_verification: 'Dalam Verifikasi',
  registered: 'Terdaftar',
  confirmed: 'Dikonfirmasi',
  participating: 'Berpartisipasi',
  finalist: 'Finalis',
  winner: 'Juara',
  participation: 'Peserta',
  final_submission: 'Final',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  submitted: 'Diajukan',
  under_review: 'Dalam Peninjauan',
  revision: 'Perlu Revisi',
  revision_required: 'Perlu Revisi',
  verified: 'Terverifikasi',
  active: 'Aktif',
  inactive: 'Nonaktif',
  online: 'Daring',
  offline: 'Luring',
  hybrid: 'Hibrida',
  accepted: 'Diterima',
  declined: 'Ditolak',
  expired: 'Kedaluwarsa'
};

export function formatStatus(status) {
  if (!status) return '—';
  return statusLabels[status] || status.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}
