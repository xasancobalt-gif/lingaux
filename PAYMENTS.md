# LINGAUX payments — active integration (October 2026)

## Active payment providers
- India (INR): **PayU**, `POST /api/checkout/payu`.
- Global (USD): **PayPal**, `POST /api/checkout/paypal`.
- Cashfree is not part of active checkout. Legacy gateway endpoints, if retained, are not the user-facing payment flow.

## Non-negotiable access rule
A checkout request creates a `pending_checkout` subscription only. **Never grant paid access on a browser redirect, a client-supplied status, a pending order, or an unverified notification.** Paid access is activated exclusively through `activatePendingSubscription` after server-side reconciliation.

## PayU
- `src/lib/payu.ts`: SHA-512 request hash, response hash verification, and merchant `verify_payment` API reconciliation.
- `src/app/api/checkout/payu/route.ts`: authenticated checkout, tier/amount calculation, pending DB row, redirect form fields. Requires a valid Indian mobile number.
- `src/app/api/checkout/payu/callback/route.ts`: POST callback must pass response hash verification, then PayU API verification and exact stored amount match. GET return uses transaction ID only and must independently verify.
- `src/app/api/webhooks/payu/route.ts`: verify response hash and PayU transaction API before activating.
- Production callback URL: `https://lingaux.online/api/checkout/payu/callback`
- Production notification URL: `https://lingaux.online/api/webhooks/payu`
- Required Vercel env names: `PAYU_KEY`, `PAYU_SALT`, `PAYU_ENV=test` for test, `live` only after production approval. **Never commit or paste secret values.**

## PayPal
- `src/app/api/checkout/paypal/route.ts`: authenticated server-created order and pending subscription.
- `src/app/api/checkout/paypal/capture/route.ts`: capture and reconcile the PayPal order with matching DB user, currency, and captured amount before activation.
- `src/app/api/webhooks/paypal/route.ts`: PayPal signature verification plus API reconciliation before activation.
- `src/lib/paypal.ts`: credentialed PayPal OAuth and capture/order verification.
- Webhook URL: `https://lingaux.online/api/webhooks/paypal`
- Required env names: `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE`. Optional `PAYPAL_LIFETIME_USD` (required for PayPal Lifetime checkout).

## Release checks before accepting paid customers
1. Build on Vercel is READY on the latest commit and production alias points to it.
2. Unauthenticated checkout returns 401; no subscription is activated.
3. PayU test checkout: rejected/failure and forged callbacks do not upgrade.
4. PayU successful sandbox payment: webhook or callback reconciles stored amount and activates exactly once.
5. PayPal sandbox: unapproved order and mismatched amount remain locked; completed captured order upgrades correct user only.
6. Refresh signed-in session and confirm paid entitlements; test duplicate webhook delivery.
7. Verify both gateways' portal settings, transaction reconciliation, and refund/chargeback policy before switching to live credentials.
