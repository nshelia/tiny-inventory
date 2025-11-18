import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
} from "@tanstack/react-table";
import { z } from "zod";
import {
  getApiProductsOptions,
  getApiProductsQueryKey,
  getApiStoresOptions,
  deleteApiProductsByProductIdMutation,
  putApiProductsByProductIdMutation,
} from "@/lib/api/generated/@tanstack/react-query.gen";
import type { GetApiProductsResponse } from "@/lib/api/generated/types.gen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ProductForm } from "@/components/ProductForm";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Package,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";

const productsSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(10).max(100).optional(),
  category: z
    .enum(["grocery", "electronics", "apparel", "home", "other"])
    .optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStock: z.enum(["true", "false"]).optional(),
  search: z.string().optional(),
  sortBy: z.enum(["name", "price", "quantity", "createdAt"]).optional(),
  sortDirection: z.enum(["asc", "desc"]).optional(),
});

export const Route = createFileRoute("/products")({
  validateSearch: (search) => productsSearchSchema.parse(search),
  component: ProductsPage,
});

type Product = GetApiProductsResponse["data"][number];

function ProductsPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();
  const queryClient = useQueryClient();

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [localSearch, setLocalSearch] = useState(searchParams.search ?? "");
  const [localMinPrice, setLocalMinPrice] = useState(
    searchParams.minPrice?.toString() ?? ""
  );
  const [localMaxPrice, setLocalMaxPrice] = useState(
    searchParams.maxPrice?.toString() ?? ""
  );

  // Fetch products with current filters
  const { data, isLoading, isError, error } = useQuery({
    ...getApiProductsOptions({
      query: {
        page: searchParams.page ?? 1,
        pageSize: searchParams.pageSize ?? 25,
        category: searchParams.category,
        minPrice: searchParams.minPrice,
        maxPrice: searchParams.maxPrice,
        inStock: searchParams.inStock,
        search: searchParams.search,
        sortBy: searchParams.sortBy ?? "name",
        sortDirection: searchParams.sortDirection ?? "asc",
      },
    }),
  });

  // Fetch stores for the store name mapping
  const { data: storesData } = useQuery({
    ...getApiStoresOptions({
      query: { page: 1, pageSize: 100 },
    }),
  });

  const storeMap = useMemo(() => {
    const map = new Map<number, string>();
    storesData?.data.forEach((store) => {
      map.set(store.id, store.name);
    });
    return map;
  }, [storesData]);

  const updateProduct = useMutation({
    ...putApiProductsByProductIdMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: getApiProductsQueryKey(),
      });
      setEditingProduct(null);
    },
  });

  const deleteProduct = useMutation({
    ...deleteApiProductsByProductIdMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: getApiProductsQueryKey(),
      });
      setDeletingProduct(null);
    },
  });

  const updateFilters = (updates: Partial<typeof searchParams>) => {
    navigate({
      search: (prev) => ({ ...prev, ...updates, page: 1 }),
    });
  };

  const handleSearch = () => {
    updateFilters({
      search: localSearch.trim() || undefined,
      minPrice: localMinPrice ? Number(localMinPrice) : undefined,
      maxPrice: localMaxPrice ? Number(localMaxPrice) : undefined,
    });
  };

  const clearFilters = () => {
    setLocalSearch("");
    setLocalMinPrice("");
    setLocalMaxPrice("");
    navigate({ search: {} });
  };

  const columns: ColumnDef<Product>[] = useMemo(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        cell: ({ row }) => (
          <span className="text-gray-500">#{row.original.id}</span>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const isAsc =
                  searchParams.sortBy === "name" &&
                  searchParams.sortDirection === "asc";
                updateFilters({
                  sortBy: "name",
                  sortDirection: isAsc ? "desc" : "asc",
                });
              }}
            >
              Name
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <span className="font-medium text-gray-900">{row.original.name}</span>
        ),
      },
      {
        accessorKey: "storeId",
        header: "Store",
        cell: ({ row }) => (
          <span className="text-gray-700">
            {storeMap.get(row.original.storeId) ?? `Store ${row.original.storeId}`}
          </span>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ row }) => (
          <span className="capitalize text-gray-700">
            {row.original.category}
          </span>
        ),
      },
      {
        accessorKey: "price",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const isAsc =
                  searchParams.sortBy === "price" &&
                  searchParams.sortDirection === "asc";
                updateFilters({
                  sortBy: "price",
                  sortDirection: isAsc ? "desc" : "asc",
                });
              }}
            >
              Price
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <span className="font-semibold text-gray-900">
            {formatCurrency(row.original.price)}
          </span>
        ),
      },
      {
        accessorKey: "quantity",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const isAsc =
                  searchParams.sortBy === "quantity" &&
                  searchParams.sortDirection === "asc";
                updateFilters({
                  sortBy: "quantity",
                  sortDirection: isAsc ? "desc" : "asc",
                });
              }}
            >
              Stock
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <span
            className={cn(
              "font-semibold",
              row.original.quantity < 10 ? "text-orange-600" : "text-gray-900"
            )}
          >
            {formatNumber(row.original.quantity)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditingProduct(row.original)}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setDeletingProduct(row.original)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ),
      },
    ],
    [searchParams, storeMap, updateFilters]
  );

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.meta.totalPages ?? 0,
  });

  const hasFilters =
    searchParams.category ||
    searchParams.minPrice ||
    searchParams.maxPrice ||
    searchParams.inStock ||
    searchParams.search;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 pt-20">
      <section className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <Package className="h-6 w-6 text-cyan-600" />
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              All Products Inventory
            </h1>
            <p className="text-sm text-gray-500">
              View, filter, and manage products across all stores
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">
                Search by name
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="Product name..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">
                Category
              </label>
              <Select
                value={searchParams.category ?? "all"}
                onValueChange={(value) =>
                  updateFilters({
                    category:
                      value === "all"
                        ? undefined
                        : (value as typeof searchParams.category),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="grocery">Grocery</SelectItem>
                  <SelectItem value="electronics">Electronics</SelectItem>
                  <SelectItem value="apparel">Apparel</SelectItem>
                  <SelectItem value="home">Home</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">
                Price range
              </label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={localMinPrice}
                  onChange={(e) => setLocalMinPrice(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-24"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={localMaxPrice}
                  onChange={(e) => setLocalMaxPrice(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-24"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">
                Stock status
              </label>
              <Select
                value={searchParams.inStock ?? "all"}
                onValueChange={(value) =>
                  updateFilters({
                    inStock:
                      value === "all"
                        ? undefined
                        : (value as typeof searchParams.inStock),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All products" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All products</SelectItem>
                  <SelectItem value="true">In stock</SelectItem>
                  <SelectItem value="false">Out of stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSearch} size="sm">
              <Search className="mr-2 h-4 w-4" />
              Apply Filters
            </Button>
            {hasFilters && (
              <Button onClick={clearFilters} size="sm" variant="outline">
                <X className="mr-2 h-4 w-4" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Table */}
        {isError && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Unable to load products</AlertTitle>
            <AlertDescription>
              {error?.message ?? "An error occurred"}
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-600" />
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-gray-100 overflow-hidden">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No products found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {data?.meta && (
              <div className="flex items-center justify-between pt-4">
                <div className="text-sm text-gray-500">
                  Showing {data.data.length} of {data.meta.total} products
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate({
                        search: (prev) => ({
                          ...prev,
                          page: (prev.page ?? 1) - 1,
                        }),
                      })
                    }
                    disabled={!data.meta.hasPrevious}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <span className="text-sm text-gray-700">
                    Page {data.meta.page} of {data.meta.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate({
                        search: (prev) => ({
                          ...prev,
                          page: (prev.page ?? 1) + 1,
                        }),
                      })
                    }
                    disabled={!data.meta.hasNext}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Edit Product Dialog */}
      <Dialog
        open={!!editingProduct}
        onOpenChange={(open) => !open && setEditingProduct(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update the details of {editingProduct?.name}
            </DialogDescription>
          </DialogHeader>
          {editingProduct && (
            <>
              {updateProduct.isError && (
                <Alert variant="destructive">
                  <AlertTitle>Failed to update product</AlertTitle>
                  <AlertDescription>
                    {updateProduct.error?.message ?? "An error occurred"}
                  </AlertDescription>
                </Alert>
              )}
              <ProductForm
                storeId={editingProduct.storeId}
                defaultValues={{
                  storeId: editingProduct.storeId,
                  name: editingProduct.name,
                  category: editingProduct.category,
                  price: editingProduct.price,
                  quantity: editingProduct.quantity,
                }}
                onSubmit={async (values) => {
                  await updateProduct.mutateAsync({
                    path: { productId: editingProduct.id },
                    body: values,
                  });
                }}
                isSubmitting={updateProduct.isPending}
                submitLabel="Update Product"
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deletingProduct}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingProduct?.name}"? This
              action cannot be undone and will remove the product from the entire
              inventory.
            </DialogDescription>
          </DialogHeader>
          {deleteProduct.isError && (
            <Alert variant="destructive">
              <AlertTitle>Failed to delete product</AlertTitle>
              <AlertDescription>
                {deleteProduct.error?.message ?? "An error occurred"}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeletingProduct(null)}
              disabled={deleteProduct.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deletingProduct) {
                  deleteProduct.mutate({
                    path: { productId: deletingProduct.id },
                  });
                }
              }}
              disabled={deleteProduct.isPending}
            >
              {deleteProduct.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Product"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

