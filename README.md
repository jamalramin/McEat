# 🍔 McEat – Restaurant Ordering Website

McEat is a modern, responsive restaurant ordering website with a customer storefront and a staff dashboard. Built with Next.js, React, and TypeScript, it allows customers to browse menus, place orders, manage their accounts, and track their order history.

Restaurant staff can securely manage incoming orders and update their statuses through a password-protected dashboard.

## ✨ Features

- 📱 Responsive restaurant storefront
- 🍕 Categorized food menu with filtering
- 🛒 Shopping cart with quantity controls
- 👤 Customer registration and login
- 📋 Personal order history
- 📧 Optional SMTP order confirmation emails
- 🔐 Password-protected staff dashboard
- 📦 Live order status management
- 🗄️ SQLite database for local development
- ☁️ Neon PostgreSQL support for production
- 🌙 Light and dark themes

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Neon PostgreSQL | Production database |
| better-sqlite3 | Local database |
| Nodemailer | Email notifications |
| pnpm | Package manager |

## 📋 Prerequisites

Before installing McEat, make sure you have:

- Node.js 20 or newer
- pnpm 12 or newer
- SQLite support for local development
- A Neon PostgreSQL database for production deployments

## 🚀 Installation

**1. Clone the repository**

```bash
git clone https://github.com/jamalramin/McEat
cd McEat
```

**2. Install dependencies**

```bash
pnpm install
```

**3. Start the development server**

```bash
pnpm dev
```

**4. Open the application**

Visit:

http://localhost:3000

## 🗄️ Database Configuration

### Local Development – SQLite

When `DATABASE_URL` is not configured, McEat automatically uses SQLite.

The database is created automatically at:

```text
data/mceat.db
```

The database directory is also created automatically when needed.

SQLite is intended for local development or environments with persistent storage.

### Production – Neon PostgreSQL

For production deployments, McEat supports Neon Serverless PostgreSQL.

1. Create a database at https://neon.tech
2. Copy your database connection string.
3. Add it to your environment variables:

```env
DATABASE_URL=your_neon_connection_string
```

When `DATABASE_URL` is configured, McEat automatically uses PostgreSQL instead of SQLite.

## 🔑 Environment Variables

Create a `.env.local` file in the project root.

### Database

```env
DATABASE_URL=your_neon_connection_string
```

Optional for local SQLite development. Required for Vercel deployments.

### Admin Authentication

```env
ADMIN_USERNAME=your_admin_username
ADMIN_PASSWORD=your_strong_admin_password
ADMIN_SESSION_SECRET=your_unique_admin_session_secret
```

### Customer Authentication

```env
CUSTOMER_SESSION_SECRET=your_unique_customer_session_secret
```

### SMTP Email (Optional)

Configure SMTP variables if you want customers to receive order confirmation emails.

Use your SMTP provider's host, port, username, password, and sender address according to the application's configuration.

**Important:** Never expose private credentials through variables beginning with `NEXT_PUBLIC_`.

## 🔐 Authentication & Security

- Customer passwords are hashed using `scrypt`.
- Customer sessions use signed, HTTP-only cookies.
- Staff access is protected by admin authentication.
- Admin credentials and session secrets are required in production.
- Admin and customer session cookies currently expire after 60 seconds.

Change all development credentials before deploying the application.

## 📂 Application Routes

### Customer Pages

| Route | Description |
|---|---|
| `/` | Restaurant storefront, menu and shopping cart |
| `/account` | Registration, login, profile and order history |

### Staff Dashboard

| Route | Description |
|---|---|
| `/admin` | Staff login and order management |

### API Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders` | Create an order |
| POST | `/api/auth/register` | Register a customer |
| POST | `/api/auth/login` | Customer login |
| GET | `/api/auth/session` | Check customer session |
| DELETE | `/api/auth/session` | Customer logout |
| GET | `/api/account` | Customer profile and order history |
| POST | `/api/admin/login` | Staff login |
| GET | `/api/admin/session` | Check admin session |
| DELETE | `/api/admin/session` | Staff logout |
| GET | `/api/admin/orders` | List all orders |
| PATCH | `/api/admin/orders` | Update order status |

## 📦 Order Statuses

Orders can have the following statuses:

- `pending`
- `confirmed`
- `preparing`
- `ready`
- `completed`
- `cancelled`

## 🍽️ Customizing the Menu

Menu items and categories are defined in the project's menu configuration file.

Each menu item can contain:

- ID
- Name
- Description
- Price
- Category
- Unsplash image identifier
- Optional badge

## 🏪 Restaurant Information

Restaurant details such as address, opening hours, and other business information are defined in the project's restaurant configuration file.

Replace the sample information with your actual restaurant details before launch.

## ☁️ Production Deployment – Vercel

McEat can be deployed using Vercel.

**Deployment steps:**

1. Push your project to GitHub.
2. Import the repository into https://vercel.com
3. Create a Neon PostgreSQL database.
4. Configure the following environment variables in Vercel:
   - `DATABASE_URL`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET`
   - `CUSTOMER_SESSION_SECRET`
   - SMTP variables (optional)
5. Deploy the application.

**Important:** Vercel deployments must use Neon PostgreSQL because serverless deployments do not provide reliable persistent local SQLite storage.

## ⚙️ Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Create production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run linting checks |

## 🔒 Security Notes

- Never commit `.env.local` to GitHub.
- Use strong, unique session secrets.
- Use a strong production admin password.
- Never expose SMTP credentials.
- Always use HTTPS in production.
- Rotate credentials if they may have been exposed.
- Replace all development-only credentials before deployment.

## 👨‍💻 Developer

**Project:** McEat  
**Type:** Full-Stack Restaurant Ordering Website  
**Framework:** Next.js  
**Language:** TypeScript

---

⭐ If you like this project, consider giving the repository a star!
