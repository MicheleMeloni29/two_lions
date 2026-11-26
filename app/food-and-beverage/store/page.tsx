import type { Metadata } from "next";
import { getOpenCartProducts } from "@/lib/opencart";
import FoodBeverageStoreContent from "./FoodBeverageStoreContent";

export const metadata: Metadata = {
  title: "Food & Beverage Store | Two Lions",
  description:
    "Two Lions Food & Beverage Store: vetrina digitale per linee food, beverage, coffee, wine, gifting e canali retail, horeca ed export.",
};

export default async function FoodBeverageStorePage() {
  const liveProducts = await getOpenCartProducts({
    category: "food-and-beverage",
  });
  return <FoodBeverageStoreContent liveProducts={liveProducts} />;
}
