# 💊 MediCart – Smart Pharmacy Billing System

A complete, modern full-stack pharmacy billing web application built with React.js, Node.js/Express, and Supabase PostgreSQL.

---

## 🚀 Tech Stack

| Layer        | Technology                        |
|--------------|-----------------------------------|
| Frontend     | React.js, HTML5, CSS3, JavaScript |
| Backend      | Node.js, Express.js               |
| Database     | Supabase (PostgreSQL)             |
| Auth         | Supabase Authentication           |
| API          | REST APIs                         |

---

## 📁 Project Structure

```
MediCart/
├── frontend/          # React.js application
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   └── styles/
│   ├── .env.example
│   └── package.json
│
├── backend/           # Node.js + Express API
│   ├── config/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── utils/
│   ├── .env.example
│   └── server.js
│
├── database/          # SQL scripts for Supabase
│   ├── schema.sql
│   ├── seed.sql
│   ├── policies.sql
│   └── orders_schema.sql
│
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js v18+
- A Supabase project (free at [supabase.com](https://supabase.com))

---

### 1. Clone the Repository

```bash
git clone https://github.com/Thillai484/Medicart.git
cd Medicart
```

---

### 2. Set Up the Database

1. Go to your Supabase project dashboard
2. Open the **SQL Editor**
3. Run the scripts in this order:
   - `database/schema.sql`
   - `database/seed.sql`
   - `database/policies.sql`
   - `database/orders_schema.sql`

---

### 3. Configure Backend Environment

```bash
cd backend
cp .env.example .env
# Fill in your Supabase credentials
npm install
npm run dev
```

---

### 4. Configure Frontend Environment

```bash
cd frontend
cp .env.example .env
# Fill in your Supabase public key and backend URL
npm install
npm run dev
```

---

## 🌐 API Endpoints

| Method | Endpoint               | Description                     |
|--------|------------------------|---------------------------------|
| GET    | /api/medicines         | Fetch all medicines             |
| GET    | /api/medicines/:id     | Fetch medicine by ID            |
| POST   | /api/cart/calculate    | Calculate bill from cart items  |
| GET    | /api/cart              | Get user's cart                 |
| POST   | /api/cart/items        | Add item to cart                |
| PUT    | /api/cart/items/:id    | Update cart item quantity       |
| DELETE | /api/cart/items/:id    | Remove item from cart           |

---

## 💰 Business Rules

| Condition                    | Rule                    |
|------------------------------|-------------------------|
| Subtotal < ₹500             | No discount             |
| Subtotal ₹500 – ₹999        | 5% discount             |
| Subtotal ≥ ₹1000            | 10% discount            |
| Delivery fee                 | ₹40                     |
| Free delivery               | Orders above ₹500       |

---

## 🔐 Security

- All credentials stored in `.env` files (never committed)
- Backend validates all medicine prices from database (never trusts frontend prices)
- Supabase Row Level Security (RLS) enabled
- JWT authentication on all protected routes

---

## 🚀 Deployment

Deploy in this order: **Supabase → Render → Vercel → update CORS & Auth URLs**.

### 1. Supabase (Database & Auth)
1. Create a Supabase project and run the SQL scripts in **SQL Editor** in order:
   `database/schema.sql` → `database/seed.sql` → `database/policies.sql` → `database/orders_schema.sql`
2. From **Project Settings → API**, copy:
   - `SUPABASE_URL` (Project URL)
   - `SUPABASE_SERVICE_ROLE_KEY` (service_role secret — **backend only**, never expose in frontend)
   - `VITE_SUPABASE_ANON_KEY` (anon public key — safe for frontend)

### 2. Render (Backend)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `PORT=5000` (or leave Render's default `PORT`)
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `FRONTEND_URL` (set to your Vercel URL, e.g. `https://medicart-30.vercel.app`; comma-separated if multiple)

### 3. Vercel (Frontend)
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_API_URL` (your Render backend URL, e.g. `https://medicart-ota3.onrender.com`)

### 4. Post-Deploy: Update CORS & Auth URLs
1. **Render**: Set `FRONTEND_URL` to `https://medicart-30.vercel.app` (no trailing slash needed) and redeploy if needed.
2. **Supabase**: Under **Authentication → URL Configuration**:
   - **Site URL**: `https://medicart-30.vercel.app`
   - **Redirect URLs**: `https://medicart-30.vercel.app` and `https://medicart-30.vercel.app/**` (plus `http://localhost:5173/**` for local dev)

---

## 📄 License

MIT License — for educational/demo purposes.

---

> Built as part of a full-stack development assignment.
