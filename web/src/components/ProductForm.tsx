import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { Product } from '@/types/api';

const categories: Product['category'][] = ['grocery', 'electronics', 'apparel', 'home', 'other'];

const productSchema = z.object({
  storeId: z.number().int().positive(),
  name: z.string().min(2, 'Name is required').max(160, 'Name is too long'),
  category: z.enum(categories),
  price: z
    .number({ required_error: 'Price is required' })
    .nonnegative('Price cannot be negative')
    .max(100000, 'Price must be less than $100,000'),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be a whole number')
    .nonnegative('Quantity cannot be negative')
    .max(100000, 'Quantity must be less than 100,000')
});

export type ProductFormValues = z.infer<typeof productSchema>;

type ProductFormProps = {
  storeId: number;
  defaultValues?: Partial<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => Promise<void> | void;
  submitLabel?: string;
  isSubmitting?: boolean;
};

export const ProductForm = ({
  storeId,
  defaultValues,
  onSubmit,
  submitLabel = 'Save product',
  isSubmitting
}: ProductFormProps) => {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      storeId,
      name: '',
      category: 'grocery',
      price: 0,
      quantity: 0,
      ...defaultValues
    }
  });

  useEffect(() => {
    form.reset({
      storeId,
      name: '',
      category: 'grocery',
      price: 0,
      quantity: 0,
      ...defaultValues
    });
  }, [defaultValues, form, storeId]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(values);
  });

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product name</FormLabel>
              <FormControl>
                <Input placeholder="Ex: Noise Cancelling Headphones" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <FormControl>
                <select
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value as Product['category'])}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price (USD)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100000"
                    placeholder="0.00"
                    value={field.value === undefined ? '' : field.value}
                    onChange={(event) => {
                      const nextValue = event.target.value === '' ? undefined : Number(event.target.value);
                      field.onChange(nextValue);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="quantity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quantity</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    max="100000"
                    placeholder="0"
                    value={field.value === undefined ? '' : field.value}
                    onChange={(event) => {
                      const nextValue = event.target.value === '' ? undefined : Number(event.target.value);
                      field.onChange(nextValue);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Saving...' : submitLabel}
        </Button>
      </form>
    </Form>
  );
};


