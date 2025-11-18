import { useMemo, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StoreForm } from "@/components/StoreForm";
import { ProductForm } from "@/components/ProductForm";
import {
  getApiStoresByStoreIdOptions,
  getApiStoresByStoreIdQueryKey,
  getApiStoresQueryKey,
  putApiStoresByStoreIdMutation,
  postApiProductsMutation,
  putApiProductsByProductIdMutation,
  deleteApiProductsByProductIdMutation,
} from "@/lib/api/generated/@tanstack/react-query.gen";
import type { GetApiStoresByStoreIdResponse } from "@/lib/api/generated/types.gen";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Package,
  Pencil,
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

  const { data, isLoading, isError, error } = useQuery({
    ...getApiStoresByStoreIdOptions({
      path: { storeId: numericId },
    }),
    enabled: Number.isFinite(numericId),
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

  const deleteProduct = useMutation({
    ...deleteApiProductsByProductIdMutation(),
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
    await createProduct.mutateAsync({ body: values });
  };

  const handleUpdateProduct = async (values: {
    storeId: number;
    name: string;
    category: "grocery" | "electronics" | "apparel" | "home" | "other";
    price: number;
    quantity: number;
  }) => {
    if (editingProduct) {
      await updateProduct.mutateAsync({
        path: { productId: editingProduct.id },
        body: values,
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
                            onClick={() =>
                              deleteProduct.mutate({
                                path: { productId: product.id },
                              })
                            }
                            disabled={
                              deleteProduct.isPending &&
                              deleteProduct.variables?.path?.productId ===
                                product.id
                            }
                          >
                            <Trash2 className="mr-1 h-3 w-3" />
                            Delete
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
                  {createProduct.error?.message ?? "An error occurred"}
                </AlertDescription>
              </Alert>
            )}
            {updateProduct.isError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>Failed to update product</AlertTitle>
                <AlertDescription>
                  {updateProduct.error?.message ?? "An error occurred"}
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
