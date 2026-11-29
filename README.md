# MMH Trading Academy

Website for MMH Trading Academy ([mmhtradingacademy.com](https://mmhtradingacademy.com)): trading courses, premium
signals, free MMH Elite Signals for members, crypto checkout with manual verification, and a single-level partner
(affiliate) program with referral teams.

**Stack:** Next.js 16 (App Router) · React 19 · MongoDB with Mongoose · NextAuth (credentials, JWT) · Tailwind CSS 4 ·
Cloudinary (image uploads) · Nodemailer (SMTP email). Hosted on Vercel.

> This Next.js version has breaking changes compared to older releases. Check `node_modules/next/dist/docs/` before
> changing framework-level code (routing, middleware, caching).

---

## Getting started

```bash
npm install
# create .env.local with the variables listed below
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server (webpack). Slower than production; that's normal. |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm test` | THC alert tests (`thc-alerts.test.js`) |
| `node scripts/create-admin.mjs` | Create an admin account (run in a terminal; asks for the password) |
| `node --env-file=.env.local scripts/set-course-prices.mjs` | Set launch prices: MSNR $248, MMH Trading Strategies $500, hide SMC |

No database migration is needed: MongoDB creates collections on first use.

---

## Environment variables

Set these in `.env.local` for development and in **Vercel → Settings → Environment Variables** for production.
Redeploy after changing them on Vercel.

### Required

| Variable | Example | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb+srv://…` | Database |
| `NEXTAUTH_SECRET` | long random string | Signs login sessions (also used to hash IPs) |
| `NEXTAUTH_URL` | `https://mmhtradingacademy.com` | Public site URL (`http://localhost:3000` locally). Used for auth and email links |
| `NEXT_PUBLIC_SITE_URL` | `https://mmhtradingacademy.com` | Domain used in partners' referral links |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | `your-cloud` | Image uploads (the unsigned preset `mmhtrading` must exist) |
| `PAYMENT_USDT_BEP20_ADDRESS` | `0x…` | USDT wallet on BNB Smart Chain |
| `PAYMENT_USDT_TRC20_ADDRESS` | `T…` | USDT wallet on Tron |
| `PAYMENT_USDT_ERC20_ADDRESS` | `0x…` | USDT wallet on Ethereum |
| `ADMIN_WHATSAPP_NUMBER` | `966549357534` | Admin WhatsApp (digits with country code) for payment proofs and "Other" payments |

Only wallets with an address set are offered at checkout.

### Email (signal alerts and signup emails)

| Variable | Example |
| --- | --- |
| `SMTP_HOST` | `smtp.example.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` / `SMTP_PASS` | provider credentials |
| `SMTP_FROM` | `Trading Academy <alerts@example.com>` |
| `SMTP_SECURE` | `false` for port 587 (STARTTLS), `true` for 465 |
| `ADMIN_NOTIFY_EMAIL` | optional: where new-signup notifications go (a built-in default is used if unset) |

### THC bot

| Variable | Purpose |
| --- | --- |
| `THC_BOT_API_TOKEN` | Shared secret the bot sends to `POST /api/thc-alerts` |
| `THC_TEST_RECIPIENTS` | Optional, comma-separated: when set, **only** these addresses receive THC alert emails (for testing). Leave unset in production |

### Optional settings (defaults shown)

| Variable | Default | Purpose |
| --- | --- | --- |
| `SIGNALS_PRICE_USD` | `50` | Premium Signals price |
| `SIGNALS_DURATION_DAYS` | `30` | Days of signals access per purchase (renewals stack) |
| `PAYMENT_VERIFY_MINUTES` | `30` | Countdown shown to the customer after submitting a payment |
| `AFFILIATE_REFERRAL_DISCOUNT_PERCENT` | `5` | Discount for referral team members |
| `AFFILIATE_COOKIE_DAYS` | `30` | How long a referral link is remembered before the visitor signs up |
| `AFFILIATE_HOLD_DAYS` | `7` | Days a commission stays pending (refund protection) |
| `AFFILIATE_MIN_WITHDRAWAL` | `10` | Minimum partner payout (USD) |

---

## Products and access

| Product | Price | Access |
| --- | --- | --- |
| MSNR | $248 | Lifetime course access |
| MMH Trading Strategies | $500 | Lifetime course access |
| Premium Signals | $50 | 30 days of Forex / Stocks / Crypto signals; renewals extend the end date |
| MMH Elite Signals | Free | Any logged-in account (`/elite-signals`) |

- Course prices, level badges and visibility are set in **Admin → Manage Courses → Edit**. Untick
  **Show on website & sell** to hide a course: it disappears from the site and can't be bought, but enrolled students
  keep access (SMC is hidden this way).
- Clicking a locked course or the Signals menu sends the visitor to the checkout for it.
- Admins can still grant course or signals access by hand in **Admin → Users** (admin-granted signals access never
  expires).

---

## Checkout and payments (`/checkout`)

There is no payment gateway. Payment is manual and verified by the admin:

1. The customer picks **USDT BEP20 / TRC20 / ERC20**, sees the MMH wallet address and the exact USDT amount, and pays.
2. They enter the **transaction hash (TxID)** and their **WhatsApp number**, and **upload a payment screenshot**.
3. A countdown shows that the admin is verifying, with a **Verify through WhatsApp** button that opens the admin's
   WhatsApp with the order details pre-filled. The status updates automatically.
4. **Other** opens the admin's WhatsApp with an "I want to pay fees for …" message, for any other payment method.
5. The admin reviews the order in **Admin → Orders & Payments** (`/admin/orders`): screenshot, TxID with a
   **Verify on blockchain** link, and a **WhatsApp customer** button. **Approve** unlocks access and creates the
   partner's commission. **Reject** needs a note. **Refund** can remove access and reverses the commission.

Customers track their orders at `/orders`. A TxID can only be submitted once.

---

## Partner program and referral teams

Single-level only: partners earn on direct sales, never on sub-partners.

**How a referral works**

1. A partner applies at `/affiliate/register`; the admin approves them in **Admin → Affiliates**. Approval creates
   their referral link: `https://mmhtradingacademy.com/ref/<code>`.
2. The referral link opens the **signup page** ("You're joining <partner>'s team"). Everyone who signs up through it
   joins that partner's **team permanently**. Logged-in users without a team get a **Join team** button.
3. Team members get **5% off every purchase automatically**. No coupon code is shown or typed anywhere.
4. Every approved purchase by a team member earns the partner a commission on the amount paid. A team member can't
   switch to another partner.

**Commission tiers** (by successful referred sales; a new rate applies to sales after the upgrade)

| Tier | Sales | Rate |
| --- | --- | --- |
| Starter Partner | 0–9 | 8% |
| Pro Partner | 10–19 | 12% |
| Ultra-Pro Partner | 20–29 | 16% |
| Elite Partner | 30+ **and** admin approval | 20% |

**Commission lifecycle:** pending for 7 days → available → included in a withdrawal → paid. Refunds reverse the
commission; if it was already paid out, the amount is deducted from the partner's next payout. One order can only
ever create one commission.

**Payouts:** partners save JazzCash, Easypaisa or bank details and withdraw their full available balance (minimum $10).
The admin marks the withdrawal paid (with a transaction reference) or rejects it (the money returns to the balance).

**Anti-fraud:** purchases by the partner's own account, email, phone or payout number are blocked from earning
commission. A buyer on the same network (IP) as the partner is **not** blocked (families and offices share IPs); the
admin sees a warning on the order instead and can reject that commission.

**Partner pages:** `/affiliate-program` (public info), `/affiliate/register`, `/affiliate/login`,
`/affiliate/dashboard`, `/affiliate/commissions`, `/affiliate/withdrawals`, `/affiliate/terms`.

---

## Admin panel (`/admin`)

Admin accounts only (role `ADMIN`). Main sections:

| Section | Path | What it's for |
| --- | --- | --- |
| Orders & Payments | `/admin/orders` | Verify and approve, reject or refund customer payments |
| Affiliates | `/admin/affiliates` | Approve, reject or suspend partners · Elite 20% toggle · commissions · withdrawals · banners and captions |
| Users | `/admin` → Users | Accounts, course access, manual signals access |
| Manage Courses | `/admin` → Manage Courses | Course content, price, level badge, visibility |
| Signals, Analysis, Results, Brokers, Landing, Leads, Contact | `/admin` | Site content |

Marketing captions added under Affiliates → Banners & Copy can use `{link}`, which is replaced by each partner's
referral link on their dashboard.

---

## Signal email alerts

When an admin posts a signal, users with active signals access (and admins) get a site notification and an email.
New student accounts must have a valid email address; for existing accounts add one in **Admin → Users → Edit**
(a username that is an email address is used as a fallback). Signals are still saved if the email provider is down;
delivery errors are logged.

## THC bot alerts (MMH Elite Signals)

The bot posts authenticated alerts to `POST /api/thc-alerts` using `THC_BOT_API_TOKEN` (the same secret must be set
in the bot, with `THC_ACADEMY_ALERTS_URL` pointing at `https://mmhtradingacademy.com/api/thc-alerts`).

- Accepted fields: `eventId`, `alertType` (`NEW_THC`, `FAILED_THC_REVERSED`), `symbol`, `timeframe`
  (M15, M30, H1, H4, D1), `direction`, `entry`, `sl`, `tp`.
- `GET /api/thc-alerts` (the Elite Signals feed) requires a logged-in account.
- Delivery status is stored per event and recipient. Retries skip recipients already accepted by SMTP and retry the
  rest. SMTP acceptance does not guarantee inbox delivery, and a crash between acceptance and saving the status can
  cause a duplicate email on retry.

---

## Deploying to Vercel

1. Push to GitHub; Vercel builds automatically.
2. Set all environment variables above in **Vercel → Settings → Environment Variables**. `NEXTAUTH_URL` and
   `NEXT_PUBLIC_SITE_URL` must be `https://mmhtradingacademy.com`.
3. Redeploy after adding or changing variables.
4. Check that the Cloudinary preset `mmhtrading` allows unsigned uploads (used for payment screenshots).
