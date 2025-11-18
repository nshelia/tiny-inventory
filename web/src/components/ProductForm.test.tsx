import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductForm } from './ProductForm';

describe('ProductForm', () => {
  const defaultProps = {
    storeId: 1,
    onSubmit: vi.fn()
  };

  it('should render all form fields', () => {
    render(<ProductForm {...defaultProps} />);

    expect(screen.getByLabelText(/product name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/quantity/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save product/i })).toBeInTheDocument();
  });

  it('should display validation errors for invalid inputs', async () => {
    const user = userEvent.setup();
    render(<ProductForm {...defaultProps} />);

    const nameInput = screen.getByLabelText(/product name/i);
    await user.type(nameInput, 'A'); // too short

    const submitButton = screen.getByRole('button', { name: /save product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    });
  });

  it('should have price input with min and max constraints', () => {
    render(<ProductForm {...defaultProps} />);

    const priceInput = screen.getByLabelText(/price/i) as HTMLInputElement;
    expect(priceInput).toHaveAttribute('min', '0');
    expect(priceInput).toHaveAttribute('max', '100000');
    expect(priceInput).toHaveAttribute('type', 'number');
  });

  it('should have quantity input with min and max constraints', () => {
    render(<ProductForm {...defaultProps} />);

    const quantityInput = screen.getByLabelText(/quantity/i) as HTMLInputElement;
    expect(quantityInput).toHaveAttribute('min', '0');
    expect(quantityInput).toHaveAttribute('max', '100000');
    expect(quantityInput).toHaveAttribute('type', 'number');
  });

  it('should submit valid form data', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ProductForm {...defaultProps} onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText(/product name/i);
    const priceInput = screen.getByLabelText(/price/i);
    const quantityInput = screen.getByLabelText(/quantity/i);

    await user.type(nameInput, 'Laptop Computer');
    await user.clear(priceInput);
    await user.type(priceInput, '999.99');
    await user.clear(quantityInput);
    await user.type(quantityInput, '25');

    const submitButton = screen.getByRole('button', { name: /save product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        storeId: 1,
        name: 'Laptop Computer',
        category: 'grocery', // default
        price: 999.99,
        quantity: 25
      });
    });
  });

  it('should populate form with default values', () => {
    const defaultValues = {
      storeId: 1,
      name: 'Existing Product',
      category: 'electronics' as const,
      price: 599.99,
      quantity: 10
    };

    render(<ProductForm {...defaultProps} defaultValues={defaultValues} />);

    const nameInput = screen.getByLabelText(/product name/i) as HTMLInputElement;
    const priceInput = screen.getByLabelText(/price/i) as HTMLInputElement;
    const quantityInput = screen.getByLabelText(/quantity/i) as HTMLInputElement;

    expect(nameInput.value).toBe('Existing Product');
    expect(priceInput.value).toBe('599.99');
    expect(quantityInput.value).toBe('10');
  });

  it('should display custom submit label', () => {
    render(<ProductForm {...defaultProps} submitLabel="Update Product" />);

    expect(screen.getByRole('button', { name: /update product/i })).toBeInTheDocument();
  });

  it('should disable submit button when submitting', () => {
    render(<ProductForm {...defaultProps} isSubmitting={true} />);

    const submitButton = screen.getByRole('button');
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveTextContent(/saving/i);
  });

  it('should allow selecting different categories', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ProductForm {...defaultProps} onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText(/product name/i);
    await user.type(nameInput, 'Test Product');

    const categorySelect = screen.getByLabelText(/category/i);
    await user.selectOptions(categorySelect, 'electronics');

    const submitButton = screen.getByRole('button', { name: /save product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'electronics'
        })
      );
    });
  });
});

