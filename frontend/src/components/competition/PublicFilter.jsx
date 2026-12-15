import { useEffect, useId, useState } from 'react';
import Button from '../ui/Button';
import Card from '../ui/Card';

const levels = ['Internal Kampus', 'Regional', 'Nasional', 'Internasional'];
const modes = [
  ['online', 'Daring'],
  ['offline', 'Luring'],
  ['hybrid', 'Hibrida']
];
const radioClassName = 'appearance-none h-4 w-4 shrink-0 cursor-pointer rounded-full border border-gray-300 transition-colors checked:border-orange-500 checked:bg-orange-500 checked:shadow-[inset_0_0_0_3px_white] focus:outline-none';

function RadioOption({ name, value, checked, onChange, children }) {
  return (
    <label className="mb-2 flex cursor-pointer items-center gap-3 text-sm text-slate-700">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className={radioClassName} />
      {children}
    </label>
  );
}

export default function PublicFilter({ filters, categories = [], onApply, onReset }) {
  const id = useId();
  const [draftFilters, setDraftFilters] = useState(filters);
  const selectedMode = draftFilters.mode || '';

  useEffect(() => {
    setDraftFilters(filters);
  }, [filters.category_id, filters.deadline, filters.is_free, filters.level, filters.mode, filters.participation_type]);

  function updateDraftFilter(key, value) {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <Card className="h-fit space-y-5 !rounded-xl p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">Filter Kompetisi</h2>
        <button type="button" onClick={onReset} className="text-sm font-medium text-orange-600 hover:underline">Reset</button>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Level</legend>
        <RadioOption name={`${id}-level`} value="" checked={!draftFilters.level} onChange={() => updateDraftFilter('level', '')}>Semua level</RadioOption>
        {levels.map((level) => <RadioOption key={level} name={`${id}-level`} value={level} checked={draftFilters.level === level} onChange={() => updateDraftFilter('level', level)}>{level}</RadioOption>)}
      </fieldset>

      <div>
        <label htmlFor={`${id}-category`} className="mb-2 block text-sm font-bold text-slate-800">Kategori</label>
        <select id={`${id}-category`} value={draftFilters.category_id || ''} onChange={(event) => updateDraftFilter('category_id', event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30">
          <option value="">Semua kategori</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Mode</legend>
        <label className="mb-2 flex cursor-pointer items-center gap-3 text-sm text-slate-700">
          <input type="checkbox" checked={!selectedMode} onChange={() => updateDraftFilter('mode', '')} className={radioClassName} />
          Semua mode
        </label>
        {modes.map(([mode, label]) => (
          <label key={mode} className="mb-2 flex cursor-pointer items-center gap-3 text-sm capitalize text-slate-700">
            <input type="checkbox" checked={selectedMode === mode} onChange={() => updateDraftFilter('mode', selectedMode === mode ? '' : mode)} className={radioClassName} />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Tipe Partisipasi</legend>
        <RadioOption name={`${id}-participation`} value="" checked={!draftFilters.participation_type} onChange={() => updateDraftFilter('participation_type', '')}>Semua</RadioOption>
        <RadioOption name={`${id}-participation`} value="individu" checked={draftFilters.participation_type === 'individu'} onChange={() => updateDraftFilter('participation_type', 'individu')}>Individu</RadioOption>
        <RadioOption name={`${id}-participation`} value="tim" checked={draftFilters.participation_type === 'tim'} onChange={() => updateDraftFilter('participation_type', 'tim')}>Tim</RadioOption>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Harga</legend>
        <RadioOption name={`${id}-price`} value="" checked={draftFilters.is_free === ''} onChange={() => updateDraftFilter('is_free', '')}>Semua</RadioOption>
        <RadioOption name={`${id}-price`} value="true" checked={draftFilters.is_free === 'true'} onChange={() => updateDraftFilter('is_free', 'true')}>Gratis</RadioOption>
        <RadioOption name={`${id}-price`} value="false" checked={draftFilters.is_free === 'false'} onChange={() => updateDraftFilter('is_free', 'false')}>Berbayar</RadioOption>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Sisa waktu pendaftaran</legend>
        <RadioOption name={`${id}-deadline`} value="" checked={!draftFilters.deadline} onChange={() => updateDraftFilter('deadline', '')}>Semua</RadioOption>
        <RadioOption name={`${id}-deadline`} value="7" checked={draftFilters.deadline === '7'} onChange={() => updateDraftFilter('deadline', '7')}>Kurang dari 7 hari</RadioOption>
        <RadioOption name={`${id}-deadline`} value="30" checked={draftFilters.deadline === '30'} onChange={() => updateDraftFilter('deadline', '30')}>Kurang dari 30 hari</RadioOption>
      </fieldset>

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <Button type="button" className="w-full !bg-orange-500 !text-white hover:!bg-orange-600" onClick={() => onApply(draftFilters)}>Terapkan Filter</Button>
        <Button type="button" variant="ghost" className="w-full text-slate-500" onClick={onReset}>Reset Filter</Button>
      </div>
    </Card>
  );
}
