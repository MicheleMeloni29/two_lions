import type { Metadata } from "next";
import { getOpenCartProducts } from "@/lib/opencart";
import CheckoutContent from "./CheckoutContent";

export const metadata: Metadata = {
  title: "Checkout | Two Lions",
  description: "Checkout Parfum Store.",
};

export default async function CheckoutPage() {
  const [liveParfums, liveBeers] = await Promise.all([
    getOpenCartProducts({ category: "parfum" }),
    getOpenCartProducts({ category: "food-and-beverage" }),
  ]);
  const liveProducts = [...(liveParfums ?? []), ...(liveBeers ?? [])];
  return (
    <CheckoutContent
      liveProducts={liveProducts.length > 0 ? liveProducts : null}
    />
  );
}
