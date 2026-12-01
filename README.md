# Bazaaro 🛍️

A multi-vendor marketplace built with the MERN stack. Shoppers browse and buy, sellers list products,
admins approve accounts and route orders, and delivery partners update deliveries live.

## Features

- **Storefront for everyone.** Guests can browse, search, filter by category and price, and sort by price, popularity or rating.
- **Shopping.** Cart, wishlist, "Buy now", saved addresses, cash on delivery.
- **Order tracking.** Placed → Assigned → Out for delivery → Delivered timeline. Orders can be cancelled before they ship, and the stock goes back.
- **Reviews.** Star ratings and reviews from buyers whose order was delivered.
- **Seller hub.** Sales dashboard with a 30-day chart, low-stock alerts, product management with image uploads, and orders.
- **Admin panel.** Revenue dashboard, seller and delivery-partner approvals, categories, products, users, and order assignment.
- **Delivery partner app.** Mobile-friendly delivery list with call and directions buttons and a "collect cash" reminder.
- **Security.** httpOnly cookie auth, hashed one-time codes, rate limiting, input validation, ownership checks, and prices computed on the server.

**Stack:** React 19, Vite, Tailwind CSS 4, shadcn/ui, TanStack Query, Zustand · Express 5, MongoDB/Mongoose, Zod, Cloudinary, Nodemailer

## Run locally

```bash
# API
cd server
cp .env.example .env      # then fill in MONGO_URL and JWT_SECRET at minimum
npm install
npm run seed              # optional: demo categories + products
npm run dev               # http://localhost:5000

# Frontend (second terminal)
cd client
cp .env.example .env.development
npm install
npm run dev               # http://localhost:5173
```

Create your admin account (an existing account gets promoted):

```bash
cd server
ADMIN_SEED_EMAIL=you@example.com ADMIN_SEED_PASSWORD='a-strong-password' npm run create-admin
```

Without email credentials, verification codes are printed in the API console, which is handy for local testing.

## Deploy for free (Render)

The whole app runs as **one Render web service**: Express serves the API at `/api` and the built React
site for every other URL. Being on one origin keeps the login cookie first-party (it works in Safari)
and needs no CORS setup.

| Part | Service |
|---|---|
| App (API + website) | Render free web service. It sleeps after ~15 min idle, so the first visit takes ~30–60 s |
| Database | MongoDB Atlas M0. Network Access → add `0.0.0.0/0` so Render can connect |
| Images | Cloudinary free |
| Email (OTP codes) | Brevo free (HTTP API, which works where SMTP is blocked) |

**1. Push to GitHub**, then in Render: **New → Blueprint** → pick this repo. `render.yaml` sets the build
(`npm run build`), the start command (`npm start`), the health check and a random `JWT_SECRET`.

**2. Fill in the secrets** it asks for:

| Key | Value |
|---|---|
| `MONGO_URL` | Atlas URI ending in `/bazaaro?retryWrites=true&w=majority` (the production DB) |
| `CLOUDINARY_URL` | `cloudinary://<api_key>:<api_secret>@<cloud_name>` |
| `BREVO_API_KEY` | your Brevo API key |
| `MAIL_FROM` | a verified Brevo sender email |

**3. Check it's live:** `https://<your-service>.onrender.com/api/health` should return `{"ok":true,"db":true}`.

**4. Create the admin (and optional demo data)** once, from your machine, with `server/.env` pointing `MONGO_URL` at the production database:
`npm run create-admin` (see above) and optionally `npm run seed`.

> Hosting the frontend somewhere else (e.g. Vercel)? Build the client with `VITE_API_URL=https://<api>/api`
> and set `CLIENT_URL=https://<frontend>` and `CROSS_SITE_COOKIES=true` on the API.
