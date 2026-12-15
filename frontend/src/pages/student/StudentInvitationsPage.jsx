import { useMyInvitations, useRespondToInvitation } from '../../hooks/useTeams';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

const invitationStatusLabels = {
  pending: 'Menunggu respons',
  accepted: 'Diterima',
  rejected: 'Ditolak',
  expired: 'Kedaluwarsa'
};

export default function StudentInvitationsPage() {
  const invitationsQuery = useMyInvitations();
  const respond = useRespondToInvitation();

  if (invitationsQuery.isPending) return <Spinner label="Memuat undangan..." />;
  if (invitationsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar undangan gagal dimuat.</p>;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Tim Kompetisi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Undangan Tim</h1>
        <p className="mt-2 text-sm text-slate-600">Tinjau dan respons undangan dari mahasiswa lain.</p>
      </header>
      {invitationsQuery.data.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">Belum ada undangan tim.</Card>
      ) : (
        <div className="space-y-3">
          {invitationsQuery.data.map((invitation) => (
            <Card key={invitation.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-slate-900">{invitation.team?.name || 'Tim'}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {invitation.team?.competition?.name || 'Kompetisi'} · Diundang oleh {invitation.inviter?.name || 'Ketua tim'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Berlaku sampai {formatDate(invitation.expired_at, { dateStyle: 'medium' })} · {invitationStatusLabels[invitation.status] || formatStatus(invitation.status)}
                </p>
              </div>
              {invitation.status === 'pending' && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: invitation.id, decision: 'accept' })}
                  >
                    Terima
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: invitation.id, decision: 'reject' })}
                  >
                    Tolak
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
