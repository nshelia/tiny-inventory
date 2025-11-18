export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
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
  products: Product[];
};

export type Product = {
  id: number;
  storeId: number;
  name: string;
  category: 'grocery' | 'electronics' | 'apparel' | 'home' | 'other';
  price: number;
  quantity: number;
  createdAt: string;
  updatedAt: string;
};

export type StorePayload = {
  name: string;
  location: string;
};

export type ProductPayload = {
  storeId: number;
  name: string;
  category: Product['category'];
  price: number;
  quantity: number;
};


