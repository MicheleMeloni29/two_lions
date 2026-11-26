"use client";

import StoreCatalogContent from "@/components/store/StoreCatalogContent";
import type { StoreProduct } from "@/components/store/types";
import { storePageContent } from "./storeContent";

type FoodBeverageStoreContentProps = {
  liveProducts?: StoreProduct[] | null;
};

export default function FoodBeverageStoreContent({
  liveProducts,
}: FoodBeverageStoreContentProps) {
  return (
    <StoreCatalogContent
      contentByLanguage={storePageContent}
      storeBasePath="/food-and-beverage/store"
      liveProducts={liveProducts}
    />
  );
}
