import { ProductCategory } from '../db/schema';

export type ProductDto = {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  createdAt: string;
  updatedAt: string;
};

export type StoreProductDto = ProductDto & {
  quantity: number;
};

export type StoreMetrics = {
  productCount: number;
  inventoryValue: number;
  lowStockCount: number;
};

export type StoreSummary = {
  id: number;
  name: string;
  location: string;
  createdAt: string;
  updatedAt: string;
  metrics: StoreMetrics;
};

export type StoreDetail = StoreSummary & {
  products: StoreProductDto[];
};


