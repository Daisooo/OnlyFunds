# OnlyFunds - Deployment Guide

A modern lending and savings tracker PWA built with Next.js 16, TypeScript, and PostgreSQL.

## 🚀 Deploy to Render

### Prerequisites
1. GitHub account
2. [Render account](https://render.com)
3. [Neon account](https://neon.tech) (for PostgreSQL database)

### Step 1: Push to GitHub

```bash
# Initialize git if not done
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit"

# Add your GitHub repo
git remote add origin https://github.com/YOUR_USERNAME/OnlyFunds.git

# Push
git push -u origin main
```

### Step 2: Create Neon Database

1. Go to [Neon Console](https://console.neon.tech)
2. Create a new project named `onlyfunds`
3. Copy the **Connection string** (DATABASE_URL)
4. Copy the **Direct connection string** (DIRECT_URL)

### Step 3: Deploy on Render

#### Option A: Using render.yaml (Blueprint)

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click **"New"** → **" Blueprint"**
3. Connect your GitHub repository
4. Render will detect `render.yaml` automatically
5. Review and click **"Apply"**

#### Option B: Manual Setup

1. **Create Web Service:**
   - Go to Render Dashboard
   - Click **"New"** → **"Web Service"**
   - Connect your GitHub repo
   - Configure:
     - **Name:** `onlyfunds`
     - **Environment:** `Node`
     - **Build Command:** `npm install && npm run build`
     - **Start Command:** `npm run start`
     - **Instance Type:** `Free`

2. **Add Environment Variables:**
   ```
   DATABASE_URL=your_neon_connection_string
   DIRECT_URL=your_neon_direct_connection_string
   NEXTAUTH_SECRET=generate_a_random_secret
   NEXTAUTH_URL=https://onlyfunds.onrender.com
   NODE_ENV=production
   ```

3. **Deploy!** Click **"Create Web Service"**

### Step 4: Initialize Database

After deployment, run Prisma migrations:

1. Go to your Render service → **"Shell"** tab
2. Run:
   ```bash
   npx prisma db push
   ```

Or add a build script to do this automatically.

## 📱 Features

- 💰 **Loan Management** - Track loans with customizable interest rates
- 📅 **Payment Calendar** - Visual calendar for scheduled payments
- 💵 **Savings Tracker** - Monitor savings goals
- 📊 **Profit & Loss Dashboard** - Real-time portfolio analytics
- 🌙 **Dark Mode** - Light/dark theme support
- 🔒 **PIN Lock** - Secure your app with PIN
- 📲 **PWA** - Install as mobile app
- 🔄 **Multi-Device Sync** - Real-time data synchronization

## 🛠️ Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **UI Components:** shadcn/ui
- **Database:** PostgreSQL (Neon)
- **ORM:** Prisma
- **Authentication:** NextAuth.js
- **Icons:** Lucide React

## 🔧 Local Development

```bash
# Install dependencies
npm install

# Setup database
npm run db:push

# Start development server
npm run dev
```

## 📝 Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `DIRECT_URL` | Neon direct connection string |
| `NEXTAUTH_SECRET` | Random secret for NextAuth |
| `NEXTAUTH_URL` | Your app's URL (production) |

## 📄 License

MIT
