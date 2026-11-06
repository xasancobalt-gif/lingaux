# LINGAUX Digital Products Storefront Architecture

## Overview
Replace LINGAUX learning app (90k words) with marketplace for printable worksheets.

## File Structure
```
src/
├── app/
│   ├── store/
│   │   ├── page.tsx              ← Catalog with search/filters
│   │   ├── layout.tsx            ← Store wrapper layout
│   │   └── products/
│   │       └── [slug]/page.tsx   ← Product detail (10-section sales)
│   ├── account/
│   │   ├── page.tsx              ← Purchases + downloads tab
│   │   └── downloads/page.tsx    ← All downloads
│   └── checkout/
│       └── [...slug]/page.tsx    ← Checkout modal/flow
├── components/
│   ├── Store/
│   │   ├── ProductCard.tsx       ← Grid card with badge, price, CTA
│   │   ├── ProductList.tsx       ← Filterable, paginated list
│   │   ├── ProductGrid.tsx       ← Responsive grid
│   │   ├── CheckoutModal.tsx     ← Payment modal (Razorpay/Paytm)
│   │   ├── CategoryFilter.tsx    ← Category pills
│   │   ├── SearchBar.tsx         ← Instant search
│   │   └── CoinBalance.tsx       ← Shows coins discount
│   ├── ui/
│   │   └── ... (existing)
│   └── StoreProvider.tsx         ← Context: cart, coins, products
└── lib/
    └── store-api.ts              ← Typed API client