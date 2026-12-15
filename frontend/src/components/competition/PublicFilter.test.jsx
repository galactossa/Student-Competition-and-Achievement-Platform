import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PublicFilter from './PublicFilter';

const filters = {
  category_id: '',
  deadline: '',
  is_free: '',
  level: '',
  mode: '',
  participation_type: ''
};

describe('PublicFilter', () => {
  it('applies draft filters only after choosing Terapkan Filter', () => {
    const onApply = vi.fn();
    render(<PublicFilter filters={filters} onApply={onApply} onReset={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('Nasional'));
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));
    expect(onApply).toHaveBeenCalledWith({ ...filters, level: 'Nasional' });
  });

  it('applies the selected participation type', () => {
    const onApply = vi.fn();
    render(<PublicFilter filters={filters} onApply={onApply} onReset={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('Tim'));
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));

    expect(onApply).toHaveBeenCalledWith({ ...filters, participation_type: 'tim' });
  });

  it('shows localized participation modes while retaining API values', () => {
    const onApply = vi.fn();
    render(<PublicFilter filters={filters} onApply={onApply} onReset={vi.fn()} />);

    fireEvent.click(screen.getByText('Daring'));
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));

    expect(onApply).toHaveBeenCalledWith({ ...filters, mode: 'online' });
    expect(screen.getByText('Luring')).toBeInTheDocument();
    expect(screen.getByText('Hibrida')).toBeInTheDocument();
  });
});
