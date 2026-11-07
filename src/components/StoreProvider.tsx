"use client";

import { createContext, useContext } from "react";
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { data, error } = useSWR("/api/store/products?status=published", fetcher, { revalidateOnMount: true });
  const coinsRes = useSWR("/api/profile", fetcher, { revalidateOnMount: true });
  const coins = coinsRes.data?.profile?.coins ?? 0;

  return (
    <StoreContext.Provider value={{
      products: data?.products ?? [],
      categories: data?.categories ?? [],
      coins,
      isLoading: !data && !error,
      error,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);