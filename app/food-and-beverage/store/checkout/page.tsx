import type { Metadata } from "next";
import { getOpenCartProducts } from "@/lib/opencart";
import CheckoutContent from "./CheckoutContent";

export const metadata: Metadata = {
  title: "Checkout | Two Lions",
  description: "Checkout Food & Beverage Store.",
};

export default async function CheckoutPage() {
  const [liveBeers, liveParfums] = await Promise.all([
    getOpenCartProducts({ category: "food-and-beverage" }),
    getOpenCartProducts({ category: "parfum" }),
  ]);
  const liveProducts = [...(liveBeers ?? []), ...(liveParfums ?? [])];
  return (
    <CheckoutContent
      liveProducts={liveProducts.length > 0 ? liveProducts : null}
    />
  );
}
