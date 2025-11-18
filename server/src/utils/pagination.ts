export type PaginationParams = {
  page?: number | undefined;
  pageSize?: number | undefined;
  maxPageSize?: number | undefined;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

export const normalizePagination = ({
  page,
  pageSize,
  maxPageSize = 50
}: PaginationParams) => {
  const safePageSize = Math.min(Math.max(pageSize ?? 10, 1), maxPageSize);
  const safePage = Math.max(page ?? 1, 1);

  return {
    page: safePage,
    pageSize: safePageSize,
    offset: (safePage - 1) * safePageSize,
    limit: safePageSize
  };
};

export const buildPaginationMeta = (page: number, pageSize: number, total: number): PaginationMeta => {
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  return {
    page,
    pageSize,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1
  };
};


