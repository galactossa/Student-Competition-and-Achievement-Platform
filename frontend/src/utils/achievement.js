export function getAchievementMedal(resultTitle) {
  const title = (resultTitle || '').toLocaleLowerCase();
  if (/\bjuara\s*(1|i|pertama)\b/.test(title)) {
    return { label: 'Emas', style: 'bg-amber-100 text-amber-800' };
  }
  if (/\bjuara\s*(2|ii|kedua)\b/.test(title)) {
    return { label: 'Perak', style: 'bg-slate-200 text-slate-700' };
  }
  if (/\bjuara\s*(3|iii|ketiga)\b/.test(title)) {
    return { label: 'Perunggu', style: 'bg-orange-100 text-orange-800' };
  }
  return {
    label: resultTitle || 'Prestasi Terverifikasi',
    style: 'bg-indigo-50 text-indigo-700'
  };
}
