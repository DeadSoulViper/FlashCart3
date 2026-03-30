# FlashCart Payment Gateway Setup

This project already includes a production-style Razorpay test-mode payment flow. The goal of this guide is to help you finish the setup without breaking the current FlashCart checkout flow.

## What is already implemented in the project

The following parts are already built:

- Frontend Razorpay loader:
  - [C:\FlashCart\flashcart-main\src\lib\razorpay.js](C:\FlashCart\flashcart-main\src\lib\razorpay.js)
- Checkout UI and payment selection:
  - [C:\FlashCart\flashcart-main\src\pages\CheckoutPage.jsx](C:\FlashCart\flashcart-main\src\pages\CheckoutPage.jsx)
- Secure checkout orchestration:
  - [C:\FlashCart\flashcart-main\src\providers\AppProvider.jsx](C:\FlashCart\flashcart-main\src\providers\AppProvider.jsx)
- Server-side Razorpay order creation and signature verification:
  - [C:\FlashCart\flashcart-main\supabase\functions\razorpay-checkout\index.ts](C:\FlashCart\flashcart-main\supabase\functions\razorpay-checkout\index.ts)
- Database support for payment transactions and duplicate-payment protection:
  - [C:\FlashCart\flashcart-main\supabase\schema.sql](C:\FlashCart\flashcart-main\supabase\schema.sql)

That means you do not need to redesign checkout. You only need to finish configuration and deployment.

## Architecture

The current payment flow is:

1. User selects `Razorpay Test Mode` in checkout
2. FlashCart calls the Supabase Edge Function `razorpay-checkout`
3. The function creates a Razorpay order on the server
4. Razorpay Checkout opens in the browser
5. After payment, the function verifies the Razorpay signature
6. FlashCart writes a row to `payment_transactions`
7. The shopping session moves from `ACTIVE` to `PAID`

This keeps your secret key off the frontend and prevents duplicate payments.

## Your part: things you must do

### 1. Get Razorpay test keys

From the Razorpay dashboard:

- Open `Settings`
- Open `API Keys`
- Generate or copy your `Test Key Id`
- Generate or copy your `Test Key Secret`

Use only test keys while developing.

### 2. Add frontend environment values

Edit:

[C:\FlashCart\flashcart-main\.env](C:\FlashCart\flashcart-main\.env)

Put:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_APP_NAME=FlashCart
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxx
```

Notes:
- `VITE_RAZORPAY_KEY_ID` is safe on the frontend
- never put `RAZORPAY_KEY_SECRET` in `.env` for the Vite app

### 3. Run the database schema

In Supabase SQL Editor, run:

[C:\FlashCart\flashcart-main\supabase\schema.sql](C:\FlashCart\flashcart-main\supabase\schema.sql)

This creates:
- `shopping_sessions`
- `cart_items`
- `wallet_accounts`
- `wallet_transactions`
- `payment_transactions`
- all related helper functions and RLS policies

### 4. Deploy the Edge Function

From:

[C:\FlashCart\flashcart-main](C:\FlashCart\flashcart-main)

Run:

```powershell
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase functions deploy razorpay-checkout
```

Your `project-ref` is the first part of your Supabase URL.

Example:

`https://abcdxyz.supabase.co` -> project ref = `abcdxyz`

### 5. Set Razorpay secrets for the function

Run:

```powershell
npx supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxxxx
npx supabase secrets set RAZORPAY_KEY_SECRET=your_test_secret
```

Important:
- do not put `RAZORPAY_KEY_SECRET` in the frontend `.env`
- do not manually set `SUPABASE_SERVICE_ROLE_KEY` as a custom function secret for hosted Supabase Edge Functions

### 6. Restart the app

After updating `.env`, restart the Vite server:

```powershell
npm run dev
```

## How to test payments

1. Open the app
2. Sign in
3. Add products to cart
4. Go to checkout
5. Complete the live face verification
6. Select `Razorpay Test Mode`
7. Click pay

Use Razorpay test card details such as:

- Card number: `4111 1111 1111 1111`
- Expiry: any future date
- CVV: any 3 digits
- Name: any name
- OTP: test OTP accepted by Razorpay in test mode

## What should happen after a successful payment

- Razorpay Checkout closes successfully
- `payment_transactions` gets a new row
- `shopping_sessions.status` becomes `PAID`
- Orders page shows the completed order
- Staff verification can move it to `VERIFIED`

## Troubleshooting

### Razorpay option is disabled

Check:
- `VITE_RAZORPAY_KEY_ID` exists in [C:\FlashCart\flashcart-main\.env](C:\FlashCart\flashcart-main\.env)
- you restarted `npm run dev`

### Order creation fails

Check:
- Edge Function was deployed successfully
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` were set with `npx supabase secrets set`

### Payment verifies but order does not update

Check:
- latest schema from [C:\FlashCart\flashcart-main\supabase\schema.sql](C:\FlashCart\flashcart-main\supabase\schema.sql) was run
- `payment_transactions` table exists
- `shopping_sessions` table exists

### Wallet flow still works?

Yes. The wallet checkout path is separate and still uses:

- `process_flashcart_checkout`

So enabling Razorpay does not break the existing wallet path.

## What I changed on the project side

To make payment gateway setup clearer without changing the checkout logic, I updated:

- [C:\FlashCart\flashcart-main\README.md](C:\FlashCart\flashcart-main\README.md)
- [C:\FlashCart\flashcart-main\PAYMENT_GATEWAY_SETUP.md](C:\FlashCart\flashcart-main\PAYMENT_GATEWAY_SETUP.md)

The current checkout code path remains intact.
