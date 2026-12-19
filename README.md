McEat
McEat is a restaurant ordering website and staff dashboard built with Next.js, React, and TypeScript. Customers can browse a categorized menu, add items to a cart, place orders, create an account, and view their order history. Restaurant staff can review and update orders through a password-protected dashboard.

Features
Responsive restaurant storefront
Category-based menu filtering
Shopping cart with quantity controls
Customer account registration and login
Personal order history
Optional SMTP order confirmation emails
Password-protected staff dashboard
Live order status management
SQLite database for local development
Neon PostgreSQL support for production deployments
Light and dark themes
Tech Stack
Next.js 16
React 19
TypeScript
Tailwind CSS 4
Neon Serverless PostgreSQL
better-sqlite3
Nodemailer
pnpm
Prerequisites
Node.js 20 or newer
pnpm 12 or newer
SQLite support for local development
A Neon PostgreSQL database for serverless production deployments
Installation
Clone the project and install dependencies:

Start the development server:

Open:

Local Database
When DATABASE_URL is not set, McEat uses a local SQLite database.

The database is created automatically at:

The database directory is created automatically when the application first needs to access the database.

SQLite is intended for local development or deployments with a persistent filesystem. It is not suitable for serverless platforms that use ephemeral storage or multiple application instances.

Environment Variables
Create a .env.local file in the project root.

Database
DATABASE_URL is optional for local development. It is required for Vercel deployments.

When DATABASE_URL is present, the application uses Neon PostgreSQL instead of SQLite.

Customer Authentication
Customer passwords are hashed with scrypt. Signed, HTTP-only customer session cookies are used for account login and session authentication.

Admin Authentication
Admin credentials and the admin session secret are required in production.

The local development defaults are:

Change these credentials before deploying or sharing the application.

Both admin and customer session cookies are currently configured to expire after 60 seconds.

SMTP Email
Port 465 automatically uses secure TLS.

Email confirmation is sent only when:

The customer provides an email address
All SMTP settings are configured
The SMTP server accepts the message
If an order is saved but confirmation email delivery fails, the order remains available in the staff dashboard.

Never expose secrets through variables beginning with NEXT_PUBLIC_.

Application Routes
Customer-Facing Pages
/ - Restaurant storefront, menu, and shopping cart
/account - Customer registration, login, profile, and order history
Staff Dashboard
/admin - Staff login and order management dashboard
API Routes
POST /api/orders - Create an order
POST /api/auth/register - Register a customer
POST /api/auth/login - Sign in a customer
GET /api/auth/session - Check the customer session
DELETE /api/auth/session - Sign out a customer
GET /api/account - Read the customer profile and order history
POST /api/admin/login - Sign in a staff member
GET /api/admin/session - Check the admin session
DELETE /api/admin/session - Sign out a staff member
GET /api/admin/orders - List all orders
PATCH /api/admin/orders - Update an order status
Order Statuses
pending
confirmed
preparing
ready
completed
cancelled
Menu Customization
Menu items and categories are defined in:

Each menu item can include:

An ID
A name
A description
A price
A category
An Unsplash image identifier
An optional badge
Restaurant Information
Restaurant address, opening hours, and other business details are currently defined in:

Replace the sample information with your actual business details before launch.

Production Deployment
Build the application:

Start the production server:

For Vercel deployment:

Create a Neon PostgreSQL database.
Set DATABASE_URL.
Set the admin username and password.
Set unique admin and customer session secrets.
Configure SMTP variables if order confirmation emails are required.
Deploy the project.
Scripts
Checks
Run linting:

Create a production build:

Security Notes
Do not commit .env.local
Use strong, unique session secrets
Use a strong production admin password
Do not expose SMTP credentials
Use HTTPS in production
Rotate secrets if they may have been exposed
Change all development-only credentials before deployment
