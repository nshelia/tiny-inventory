import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StoreForm } from './StoreForm';

describe('StoreForm', () => {
  it('should render all form fields', () => {
    const onSubmit = vi.fn();
    render(<StoreForm onSubmit={onSubmit} />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/location/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save store/i })).toBeInTheDocument();
  });

  it('should display validation errors for empty fields', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<StoreForm onSubmit={onSubmit} />);

    const submitButton = screen.getByRole('button', { name: /save store/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/location is required/i)).toBeInTheDocument();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should display validation error for short name', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<StoreForm onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'A');

    const submitButton = screen.getByRole('button', { name: /save store/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should submit valid form data', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<StoreForm onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText(/name/i);
    const locationInput = screen.getByLabelText(/location/i);

    await user.type(nameInput, 'Downtown Market');
    await user.type(locationInput, 'New York, NY');

    const submitButton = screen.getByRole('button', { name: /save store/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Downtown Market',
        location: 'New York, NY'
      });
    });
  });

  it('should populate form with default values', () => {
    const onSubmit = vi.fn();
    const defaultValues = {
      name: 'Existing Store',
      location: 'San Francisco, CA'
    };

    render(<StoreForm onSubmit={onSubmit} defaultValues={defaultValues} />);

    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement;
    const locationInput = screen.getByLabelText(/location/i) as HTMLInputElement;

    expect(nameInput.value).toBe('Existing Store');
    expect(locationInput.value).toBe('San Francisco, CA');
  });

  it('should display custom submit label', () => {
    const onSubmit = vi.fn();
    render(<StoreForm onSubmit={onSubmit} submitLabel="Update Store" />);

    expect(screen.getByRole('button', { name: /update store/i })).toBeInTheDocument();
  });

  it('should disable submit button when submitting', () => {
    const onSubmit = vi.fn();
    render(<StoreForm onSubmit={onSubmit} isSubmitting={true} />);

    const submitButton = screen.getByRole('button');
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveTextContent(/saving/i);
  });
});

