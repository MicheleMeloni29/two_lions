"use client";

import StoreCheckoutContent from "@/components/store/StoreCheckoutContent";
import type { StoreProduct } from "@/components/store/types";
import { storePageContent } from "../storeContent";

type CheckoutContentProps = {
  liveProducts?: StoreProduct[] | null;
};

export default function CheckoutContent({
  liveProducts,
}: CheckoutContentProps) {
  return (
    <StoreCheckoutContent
      contentByLanguage={storePageContent}
      storeBasePath="/food-and-beverage/store"
      liveProducts={liveProducts}
    />
  );
}
