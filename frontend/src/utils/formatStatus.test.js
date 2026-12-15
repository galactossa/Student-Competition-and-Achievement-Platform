import { describe, expect, it } from 'vitest';
import { formatStatus } from './formatStatus';

describe('formatStatus', () => {
  it('translates known statuses and formats unknown statuses', () => {
    expect(formatStatus('registration_open')).toBe('Pendaftaran Dibuka');
    expect(formatStatus('pending_approval')).toBe('Menunggu Persetujuan');
    expect(formatStatus('finalist')).toBe('Finalis');
    expect(formatStatus('online')).toBe('Daring');
    expect(formatStatus('custom_status')).toBe('Custom status');
    expect(formatStatus()).toBe('—');
  });
});
