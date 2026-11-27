"use client";

import { useEffect, useState } from "react";
import type { StoreProduct } from "@/components/store/types";

export type OpenCartLiveCategory = "food-and-beverage" | "parfum" | "all";

export function resolveOpenCartCategoryFromStorePath(
  storeBasePath: string
): OpenCartLiveCategory | null {
  if (storeBasePath.includes("food-and-beverage")) {
    return "food-and-beverage";
  }
  if (storeBasePath.includes("parfum")) {
    return "parfum";
  }
  return null;
}

type OpenCartProductsResponse = {
  success?: boolean;
  products?: StoreProduct[];
};

type SyncedProductsState = {
  category: OpenCartLiveCategory;
  lang: "it" | "en";
  products: StoreProduct[];
};

/**
 * Sincronizza lato client i prodotti live da OpenCart (funziona sia in Next.js dev/server
 * tramite `/api/opencart-products` sia in export statico tramite `/opencart-products.php`).
 */
export function useLiveOpenCartProducts(
  category: OpenCartLiveCategory | null,
  initialProducts: StoreProduct[] | null | undefined,
  lang: "it" | "en"
): StoreProduct[] | null | undefined {
  const [syncedState, setSyncedState] = useState<SyncedProductsState | null>(
    null
  );

  useEffect(() => {
    if (!category) return;

    const controller = new AbortController();
    let isCancelled = false;

    async function refreshFromOpenCart(activeCategory: OpenCartLiveCategory) {
      const payload = JSON.stringify({ category: activeCategory, lang });
      const primaryEndpoint =
        process.env.NEXT_PUBLIC_STATIC_EXPORT === "true"
          ? "/opencart-products.php"
          : "/api/opencart-products";
      const fallbackEndpoint =
        primaryEndpoint === "/opencart-products.php"
          ? "/api/opencart-products"
          : "/opencart-products.php";

      try {
        let res = await fetch(primaryEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          cache: "no-store",
          signal: controller.signal,
        });

        if (res.status === 404 || res.status === 405) {
          res = await fetch(fallbackEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            cache: "no-store",
            signal: controller.signal,
          });
        }

        if (!res.ok) return;

        const data = (await res.json()) as OpenCartProductsResponse;
        if (
          !isCancelled &&
          data.success &&
          Array.isArray(data.products) &&
          data.products.length > 0
        ) {
          setSyncedState({
            category: activeCategory,
            lang,
            products: data.products,
          });
        }
      } catch {
        // Mantiene i prodotti iniziali (build-time o statici) in caso di errore di rete
      }
    }

    refreshFromOpenCart(category);

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [category, lang]);

  if (
    category &&
    syncedState &&
    syncedState.category === category &&
    syncedState.lang === lang
  ) {
    return syncedState.products;
  }

  return initialProducts;
}
