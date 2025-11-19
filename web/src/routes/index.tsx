import { useState } from "react";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreForm } from "@/components/StoreForm";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";
import {
  getApiStoresOptions,
  getApiStoresQueryKey,
  postApiStoresMutation,
  deleteApiStoresByStoreIdMutation,
} from "@/lib/api/generated/@tanstack/react-query.gen";
import type { GetApiStoresResponse } from "@/lib/api/generated/types.gen";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Package, Store, Trash2 } from "lucide-react";

const searchSchema = z
  .object({
    q: z.string().optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(5).max(20).optional(),
  })
  .partial();

export const Route = createFileRoute("/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: StoresPage,
});

function StoresPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const page = search.page ?? 1;
  const pageSize = search.pageSize ?? 5;
  const [searchInput, setSearchInput] = useState(search.q ?? "");

  // Debounce search input to automatically search without pressing enter
  const debouncedSearch = useDebounce(searchInput.trim(), 500);

  // Update URL when debounced search changes
  const searchQuery = debouncedSearch || undefined;

  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, isFetching } = useQuery({
    ...getApiStoresOptions({
      query: {
        page,
        pageSize,
        search: searchQuery,
      },
    }),
    placeholderData: (previousData) => previousData,
  });

  const createStore = useMutation({
    ...postApiStoresMutation(),
    onSuccess: () => {
      // Invalidate all stores queries to refetch the list
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
    },
  });

  const deleteStore = useMutation({
    ...deleteApiStoresByStoreIdMutation(),
    onSuccess: () => {
      // Invalidate all stores queries to refetch the list
      queryClient.invalidateQueries({
        queryKey: getApiStoresQueryKey(),
      });
    },
  });

  const handlePageChange = (nextPage: number) => {
    navigate({
      search: (prev) => ({
        ...prev,
        q: searchInput.trim() || undefined,
        page: nextPage,
      }),
    });
  };

  const aggregate = data?.data.reduce<{
    inventoryValue: number;
    productCount: number;
    lowStockCount: number;
  }>(
    (acc, store) => {
      acc.inventoryValue += store.metrics.inventoryValue;
      acc.productCount += store.metrics.productCount;
      acc.lowStockCount += store.metrics.lowStockCount;
      return acc;
    },
    { inventoryValue: 0, productCount: 0, lowStockCount: 0 }
  );

  const handleCreateStore = async (values: {
    name: string;
    location: string;
  }) => {
    await createStore.mutateAsync({ body: values });
    setSearchInput("");
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
      <section className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-cyan-600">
              Tiny Inventory
            </p>
            <h2 className="text-2xl font-semibold text-gray-900">
              Stores overview
            </h2>
            <p className="text-sm text-gray-500">
              Track inventory health across every location with live metrics.
            </p>
          </div>
          <div className="flex gap-4">
            <MetricPill
              label="Total value"
              value={aggregate ? formatCurrency(aggregate.inventoryValue) : "—"}
            />
            <MetricPill
              label="Products"
              value={aggregate ? formatNumber(aggregate.productCount) : "—"}
            />
            <MetricPill
              label="Low stock"
              value={aggregate ? formatNumber(aggregate.lowStockCount) : "—"}
              variant="warning"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-gradient-to-br from-cyan-50 to-blue-50 p-6 shadow-md ring-1 ring-gray-100">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-600 text-white shadow-lg">
              <Package className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                Browse All Products
              </h3>
              <p className="text-sm text-gray-600">
                View and manage products across all stores in one place
              </p>
            </div>
          </div>
          <Button size="lg" asChild className="shadow-md">
            <Link to="/products">View All Products</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6 rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 gap-2">
              <Input
                placeholder="Search stores (automatic debounced search)"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                aria-label="Search stores"
              />
            </div>
            {isFetching && (
              <span className="text-sm text-gray-500">Searching…</span>
            )}
          </div>

          {isError && (
            <Alert variant="destructive">
              <AlertTitle>Unable to load stores</AlertTitle>
              <AlertDescription>
                {error?.message ?? "An error occurred"}
              </AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-600" />
            </div>
          ) : (
            <>
              {data?.data.length ? (
                <div className="space-y-4">
                  {data.data.map((store) => (
                    <StoreCard
                      key={store.id}
                      store={store}
                      isDeleting={
                        deleteStore.isPending &&
                        deleteStore.variables?.path?.storeId === store.id
                      }
                      onDelete={() =>
                        deleteStore.mutate({ path: { storeId: store.id } })
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center">
                  <p className="text-lg font-semibold text-gray-700">
                    No stores yet
                  </p>
                  <p className="text-sm text-gray-500">
                    Add your first store using the form on the right to get
                    started.
                  </p>
                </div>
              )}

              {data?.meta && (
                <div className="flex items-center justify-between pt-4">
                  <Button
                    variant="outline"
                    disabled={!data.meta.hasPrevious}
                    onClick={() => handlePageChange(page - 1)}
                  >
                    Previous
                  </Button>
                  <p className="text-sm text-gray-500">
                    Page {data.meta.page} of {data.meta.totalPages}
                  </p>
                  <Button
                    variant="outline"
                    disabled={!data.meta.hasNext}
                    onClick={() => handlePageChange(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-md ring-1 ring-gray-100">
          <div>
            <p className="text-sm uppercase tracking-wide text-cyan-600">
              Quick add
            </p>
            <h3 className="text-xl font-semibold text-gray-900">
              Create a store
            </h3>
            <p className="text-sm text-gray-500">
              Seed data already includes realistic examples. Add your own store
              to evaluate the UX.
            </p>
          </div>
          {createStore.isError && (
            <Alert variant="destructive">
              <AlertTitle>Could not create store</AlertTitle>
              <AlertDescription>
                {createStore.error?.message ?? "An error occurred"}
              </AlertDescription>
            </Alert>
          )}
          <StoreForm
            onSubmit={handleCreateStore}
            isSubmitting={createStore.isPending}
            submitLabel="Create store"
          />
        </div>
      </section>
    </div>
  );
}

const MetricPill = ({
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
      "rounded-xl px-4 py-2 text-sm font-semibold text-gray-700 shadow-inner shadow-gray-100",
      variant === "warning" && "text-orange-700"
    )}
  >
    <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
    <div className="text-base">{value}</div>
  </div>
);

type StoreCardProps = {
  store: GetApiStoresResponse["data"][number];
  onDelete: () => void;
  isDeleting?: boolean;
};

const StoreCard = ({ store, onDelete, isDeleting }: StoreCardProps) => {
  const storeIdParam = store.id.toString();
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 p-4 shadow-sm transition hover:border-cyan-200 hover:shadow-md md:flex-row md:items-center">
      <div className="flex flex-1 items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
          <Store className="h-6 w-6" />
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-900">{store.name}</p>
          <p className="flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="h-3.5 w-3.5" />
            {store.location}
          </p>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
            <span>{formatNumber(store.metrics.productCount)} products</span>
            <span>
              {formatCurrency(store.metrics.inventoryValue)} inventory
            </span>
            <span
              className={cn(
                store.metrics.lowStockCount > 0 &&
                  "text-orange-600 font-semibold"
              )}
            >
              {store.metrics.lowStockCount} low stock
            </span>
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link to="/stores/$storeId" params={{ storeId: storeIdParam }}>
            View store
          </Link>
        </Button>
        <Button variant="destructive" onClick={onDelete} disabled={isDeleting}>
          {isDeleting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Removing…
            </>
          ) : (
            <>
              <Trash2 className="mr-2 h-4 w-4" /> Remove
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
