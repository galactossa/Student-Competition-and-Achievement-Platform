import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import useAuth from '../../hooks/useAuth';
import Button from '../ui/Button';

const editableFields = [
  ['nidn', 'NIDN', 30],
  ['nip', 'NIP', 30],
  ['program_studi', 'Program Studi', 100],
  ['jabatan', 'Jabatan', 100]
];

export default function ProfileEditForm({ initialValues = {}, onSaved }) {
  const { refresh } = useAuth();
  const [values, setValues] = useState({
    name: initialValues.name || '',
    nidn: initialValues.nidn || '',
    nip: initialValues.nip || '',
    program_studi: initialValues.program_studi || '',
    jabatan: initialValues.jabatan || ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValues({
      name: initialValues.name || '',
      nidn: initialValues.nidn || '',
      nip: initialValues.nip || '',
      program_studi: initialValues.program_studi || '',
      jabatan: initialValues.jabatan || ''
    });
  }, [initialValues.name, initialValues.nidn, initialValues.nip, initialValues.program_studi, initialValues.jabatan]);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile({
        name: values.name,
        nidn: values.nidn || null,
        nip: values.nip || null,
        program_studi: values.program_studi || null,
        jabatan: values.jabatan || null
      });
      await refresh();
      setValues((current) => ({ ...current, ...values }));
      await onSaved?.();
      toast.success('Profil berhasil diperbarui.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Profil gagal diperbarui. Silakan coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <label className="block text-sm font-medium text-slate-700">
        Nama
        <input name="name" required minLength="3" maxLength="100" value={values.name} onChange={updateField} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
      </label>
      {editableFields.map(([field, label, maxLength]) => (
        <label key={field} className="block text-sm font-medium text-slate-700">
          {label}
          <input name={field} maxLength={maxLength} value={values[field]} onChange={updateField} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
      ))}
      <Button type="submit" loading={saving}>Simpan Profil</Button>
    </form>
  );
}
