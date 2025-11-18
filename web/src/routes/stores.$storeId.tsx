import { useMemo, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StoreForm } from "@/components/StoreForm";
import { ProductForm } from "@/components/ProductForm";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getApiStoresByStoreIdOptions,
  getApiStoresByStoreIdQueryKey,
  getApiStoresQueryKey,
  getApiStoresByStoreIdAvailableProductsOptions,
  getApiStoresByStoreIdAvailableProductsQueryKey,
  putApiStoresByStoreIdMutation,
  postApiProductsMutation,
  putApiProductsByProductIdMutation,
} from "@/lib/api/generated/@tanstack/react-query.gen";
import type { GetApiStoresByStoreIdResponse } from "@/lib/api/generated/types.gen";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  ShieldAlert,
  Store,
  Trash2,
} from "lucide-react";

export const Route = createFileRoute("/stores/$storeId")({
  component: StoreDetailPage,
});

function StoreDetailPage() {
  const { storeId } = Route.useParams();
  const numericId = Number(storeId);
  const queryClient = useQueryClient();
  const [editingProduct, setEditingProduct] = useState<
    GetApiStoresByStoreIdResponse["products"][number] | null
  >(null);
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [showAvailableProducts, setShowAvailableProducts] = useState(false);
  const [availableSearch, setAvailableSearch] = useState("");
  const [availableCategory, setAvailableCategory] = useState<string>("all");

  const { data, isLoading, isError, error } = useQuery({
    ...getApiStoresByStoreIdOptions({
      path: { storeId: numericId },
    }),
    enabled: Number.isFinite(numericId),
  });

  const { data: availableProductsData, isLoading: isLoadingAvailable } =
    useQuery({
      ...getApiStoresByStoreIdAvailableProductsOptions({
        path: { storeId: numericId },
        query: {
          page: 1,
          pageSize: 100,
          search: availableSearch || undefined,
          category:
            availableCategory === "all"
              ? undefined
              : (availableCategory as any),
        },
      }),
      enabled: Number.isFinite(numericId) && showAvailableProducts,
    });

  const updateStore = useMutation({
    ...putApiStoresByStoreIdMutation(),
    onSuccess: () => {
      // Invalidate both the specific store and the stores list
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdQueryKey({
          path: { storeId: numericId },
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
      setIsEditingStore(false);
    },
  });

  const createProduct = useMutation({
    ...postApiProductsMutation(),
    onSuccess: () => {
      // Invalidate store detail to refetch products
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdQueryKey({
          path: { storeId: numericId },
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
    },
  });

  const updateProduct = useMutation({
    ...putApiProductsByProductIdMutation(),
    onSuccess: () => {
      // Invalidate store detail to refetch products
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdQueryKey({
          path: { storeId: numericId },
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
      setEditingProduct(null);
    },
  });

  const addProductToStore = useMutation({
    mutationFn: async ({
      productId,
      quantity,
    }: {
      productId: number;
      quantity?: number;
    }) => {
      const response = await fetch(`/api/stores/${numericId}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId, quantity: quantity || 0 }),
      });

      if (!response.ok) {
        const error = await response
          .json()
          .catch(() => ({ message: "Failed to add product" }));
        throw new Error(error.message || "Failed to add product");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate store detail to refetch products
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdQueryKey({
          path: { storeId: numericId },
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
      // Invalidate available products to remove the added product from the list
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdAvailableProductsQueryKey({
          path: { storeId: numericId },
        }),
      });
      // Close the modal
      setShowAvailableProducts(false);
    },
  });

  const lowStockProducts = useMemo(
    () => data?.products.filter((product) => product.quantity < 10) ?? [],
    [data?.products]
  );

  const handleCreateProduct = async (values: {
    storeId: number;
    name: string;
    category: "grocery" | "electronics" | "apparel" | "home" | "other";
    price: number;
    quantity: number;
  }) => {
    // Create the product first (without storeId)
    const product = await createProduct.mutateAsync({
      body: {
        name: values.name,
        category: values.category,
        price: values.price,
      } as any,
    });

    // Then link it to the store with the quantity
    await addProductToStore.mutateAsync({
      productId: product.id,
      quantity: values.quantity,
    });
  };

  const handleUpdateProduct = async (values: {
    storeId: number;
    name: string;
    category: "grocery" | "electronics" | "apparel" | "home" | "other";
    price: number;
    quantity: number;
  }) => {
    if (editingProduct) {
      // Update product details
      await updateProduct.mutateAsync({
        path: { productId: editingProduct.id },
        body: {
          name: values.name,
          category: values.category,
          price: values.price,
        },
      });

      // Update quantity in this store
      const response = await fetch(
        `/api/stores/${numericId}/products/${editingProduct.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ quantity: values.quantity }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update quantity");
      }

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({
        queryKey: getApiStoresByStoreIdQueryKey({
          path: { storeId: numericId },
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
    }
  };

  if (!Number.isFinite(numericId)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Alert variant="destructive">
          <AlertTitle>Invalid store</AlertTitle>
          <AlertDescription>
            The requested store id is invalid.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-600" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Alert variant="destructive">
          <AlertTitle>Unable to load store</AlertTitle>
          <AlertDescription>
            {error?.message ?? "Please try again later."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <Button
          variant="ghost"
          asChild
          className="px-0 text-gray-500 hover:text-cyan-600"
        >
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to stores
          </Link>
        </Button>
        <span>/</span>
        <span>{data.name}</span>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start justify-between gap-4 flex-1">
            <div>
              <p className="text-sm uppercase tracking-wide text-cyan-600">
                Store
              </p>
              <h1 className="text-3xl font-semibold text-gray-900">
                {data.name}
              </h1>
              <p className="text-sm text-gray-500">{data.location}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditingStore(!isEditingStore)}
            >
              <Pencil className="mr-2 h-4 w-4" />
              {isEditingStore ? "Cancel" : "Edit Store"}
            </Button>
          </div>
          <div className="flex flex-wrap gap-4">
            <MetricCard
              label="Inventory value"
              value={formatCurrency(data.metrics.inventoryValue)}
            />
            <MetricCard
              label="Products"
              value={formatNumber(data.metrics.productCount)}
            />
            <MetricCard
              label="Low stock"
              value={formatNumber(data.metrics.lowStockCount)}
              variant={data.metrics.lowStockCount ? "warning" : "default"}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-cyan-600" />
              <div>
                <p className="text-sm uppercase tracking-wide text-cyan-600">
                  Inventory
                </p>
                <h2 className="text-xl font-semibold text-gray-900">
                  Products ({data.products.length})
                </h2>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setShowAvailableProducts(true)}
              className="gap-2"
            >
              <PackagePlus className="h-4 w-4" />
              Add from Inventory
            </Button>
          </div>
          {data.products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-gray-500">
              No products yet. Add your first item using the form on the right.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-100">
              <table className="min-w-full divide-y divide-gray-100 text-sm">
                <thead className="bg-gray-50">
                  <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Quantity</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {data.products.map((product) => (
                    <tr key={product.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500">#{product.id}</p>
                      </td>
                      <td className="px-4 py-3 capitalize text-gray-700">
                        {product.category}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        {formatCurrency(product.price)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3 text-right font-semibold",
                          product.quantity < 10
                            ? "text-orange-600"
                            : "text-gray-900"
                        )}
                      >
                        {formatNumber(product.quantity)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingProduct(product)}
                          >
                            <Pencil className="mr-1 h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={async () => {
                              if (
                                window.confirm(
                                  "Remove this product from this store?"
                                )
                              ) {
                                const response = await fetch(
                                  `/api/stores/${numericId}/products/${product.id}`,
                                  { method: "DELETE" }
                                );

                                if (response.ok) {
                                  queryClient.invalidateQueries({
                                    queryKey: getApiStoresByStoreIdQueryKey({
                                      path: { storeId: numericId },
                                    }),
                                  });
                                  queryClient.invalidateQueries({
                                    queryKey: getApiStoresQueryKey(),
                                  });
                                }
                              }
                            }}
                            title="Remove from this store"
                          >
                            <Trash2 className="mr-1 h-3 w-3" />
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {lowStockProducts.length > 0 && (
            <Alert className="bg-orange-50 text-orange-800">
              <ShieldAlert className="h-4 w-4" />
              <AlertTitle>Low stock warning</AlertTitle>
              <AlertDescription>
                {lowStockProducts.length} product
                {lowStockProducts.length > 1 ? "s are" : " is"} below the
                recommended stock threshold (less than 10 units).
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="space-y-6">
          {isEditingStore && (
            <div className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
              <div className="mb-4 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-cyan-600" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Update store
                </h3>
              </div>
              {updateStore.isError && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTitle>Failed to update</AlertTitle>
                  <AlertDescription>
                    {updateStore.error?.message ?? "An error occurred"}
                  </AlertDescription>
                </Alert>
              )}
              <StoreForm
                defaultValues={{ name: data.name, location: data.location }}
                onSubmit={async (values) => {
                  await updateStore.mutateAsync({
                    path: { storeId: numericId },
                    body: values,
                  });
                }}
                isSubmitting={updateStore.isPending}
                submitLabel="Save changes"
              />
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-cyan-600" />
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingProduct ? "Edit product" : "Add product"}
                </h3>
              </div>
              {editingProduct && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </Button>
              )}
            </div>
            {createProduct.isError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>Failed to add product</AlertTitle>
                <AlertDescription>
                  {createProduct.error?.response?.data?.message ??
                    "An error occurred"}
                </AlertDescription>
              </Alert>
            )}
            {updateProduct.isError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>Failed to update product</AlertTitle>
                <AlertDescription>
                  {updateProduct.error?.response?.data?.message ??
                    "An error occurred"}
                </AlertDescription>
              </Alert>
            )}
            <ProductForm
              key={editingProduct?.id ?? "new"}
              storeId={numericId}
              defaultValues={
                editingProduct
                  ? {
                      storeId: editingProduct.storeId,
                      name: editingProduct.name,
                      category: editingProduct.category,
                      price: editingProduct.price,
                      quantity: editingProduct.quantity,
                    }
                  : undefined
              }
              onSubmit={
                editingProduct ? handleUpdateProduct : handleCreateProduct
              }
              isSubmitting={
                editingProduct
                  ? updateProduct.isPending
                  : createProduct.isPending
              }
              submitLabel={editingProduct ? "Update product" : "Create product"}
            />
          </div>
        </div>
      </section>

      {/* Available Products Dialog */}
      <Dialog
        open={showAvailableProducts}
        onOpenChange={setShowAvailableProducts}
      >
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Products from Inventory</DialogTitle>
            <DialogDescription>
              Select products from other stores to add to {data.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">
                  Search
                </label>
                <Input
                  placeholder="Search products..."
                  value={availableSearch}
                  onChange={(e) => setAvailableSearch(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">
                  Category
                </label>
                <Select
                  value={availableCategory}
                  onValueChange={setAvailableCategory}
                >
                  <SelectTrigger>
                    <SelectValue />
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
            </div>

            {/* Products List */}
            {isLoadingAvailable ? (
              <div className="flex h-48 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-cyan-600" />
              </div>
            ) : availableProductsData?.data.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-gray-500">
                No products available from other stores
              </div>
            ) : (
              <div className="space-y-2">
                {availableProductsData?.data.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 p-4 hover:border-cyan-200 hover:bg-cyan-50/30 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span className="capitalize">{product.category}</span>
                        <span>{formatCurrency(product.price)}</span>
                        <span className="text-xs text-gray-400">
                          Product #{product.id}
                        </span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        addProductToStore.mutate({
                          productId: product.id,
                          quantity: 0,
                        });
                      }}
                      disabled={addProductToStore.isPending}
                    >
                      {addProductToStore.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Add to Store
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const MetricCard = ({
  label,
  value,
  variant = "default",
}: {
  label: string;
  value: string;
  variant?: "default" | "warning";
}) => (
  <div
    className={cn(
      "rounded-xl border border-gray-100 px-4 py-3 text-sm shadow-sm",
      variant === "warning" && "border-orange-200 bg-orange-50 text-orange-700"
    )}
  >
    <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
    <p className="text-lg font-semibold text-gray-900">{value}</p>
  </div>
);
