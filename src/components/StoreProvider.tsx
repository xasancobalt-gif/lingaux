"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDesc: string;
  fullDesc?: string;
  category: string;
  subcategory?: string;
  image?: string;
  gallery?: string;
  regularPrice: number;
  salePrice?: number;
  format: string;
  whatsIncluded?: string;
  targetAudience?: string;
  benefits?: string;
  requirements?: string;
  license?: string;
  featured: boolean;
  status: string;
  ctaType?: string;
  ctaLabel?: string;
  sales?: number;
}

export interface StoreContextValue {
  products: Product[];
  categories: { category: string; count: number }[];
  coins: number;
  isLoading: boolean;
  error: any;
}

const StoreContext = createContext<StoreContextValue>({
  products: [],
  categories: [],
  coins: 0,
  isLoading: false,
  error: null,
});

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function StoreProvider({
  children,
  initialProducts,
  initialCategories,
}: {
  children: React.ReactNode;
  initialProducts?: Product[];
  initialCategories?: { category: string; count: number }[];
}) {
  const { status } = useSession();
  const serverSeeded = Array.isArray(initialProducts) && initialProducts.length > 0;

  // Server-rendered catalog (homepage) — skip the client fetch entirely.
  const catalog = useSWR(
    serverSeeded ? null : "/api/store/products?status=published",
    fetcher,
    { revalidateOnMount: true }
  );
  // Coins only matter to signed-in users — anonymous visitors skip this call.
  const coinsRes = useSWR(status === "authenticated" ? "/api/profile" : null, fetcher);

  const products = serverSeeded ? initialProducts! : catalog.data?.products ?? [];
  const categories = initialCategories?.length ? initialCategories : catalog.data?.categories ?? [];
  const isLoading = !serverSeeded && !catalog.data && !catalog.error;

  return (
    <StoreContext.Provider value={{
      products,
      categories,
      coins: coinsRes.data?.profile?.coins ?? 0,
      isLoading,
      error: catalog.error,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);