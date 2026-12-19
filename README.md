# McEat

A restaurant storefront and order desk built with Next.js. Customers can browse the menu, build a cart, create an account, and view their own order history. Orders are stored in SQLite and are visible in the password-protected staff dashboard at `/admin`. The site also supports a saved light/dark theme and SMTP order confirmations.

## Run locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The local admin sign-in is **admin** / **Ramin**. Change these credentials before sharing or deploying the site.

The SQLite database is created automatically at `data/mceat.sqlite` on the first order request. Keep this directory on a persistent disk; local SQLite files are not suitable for serverless deployments with ephemeral filesystems or multiple application instances.

## Production configuration

Set these server-side environment variables before deploying:

```text
ADMIN_USERNAME=your-admin-name
ADMIN_PASSWORD=a-long-unique-password
ADMIN_SESSION_SECRET=a-long-random-secret
AUTH_SESSION_SECRET=a-different-long-random-secret
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM=McEat Orders <orders@example.com>
# Optional; port 465 automatically uses TLS.
SMTP_SECURE=false
```

Admin credentials and both session secrets are required in production. Admin cookies are HTTP-only, signed, and expire after 12 hours. Customer passwords are stored as scrypt hashes; customer session cookies are HTTP-only, signed, and expire after 1 minute. Closing and reopening the site within that minute keeps the customer signed in; after the minute, they must sign in again. Never expose secrets as `NEXT_PUBLIC_*` variables.

Order confirmation emails are sent only when the customer enters an email and all SMTP settings are configured with a valid sender. If the email cannot be sent, the order is still saved and the customer is told that the confirmation was not delivered. The order form collects a name, phone number, delivery address, optional email, and optional notes. No online payment is collected. Replace the sample restaurant address and hours in `app/page.tsx` with your real business details before launch.

## Checks

```bash
pnpm lint
pnpm build
```
