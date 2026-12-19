import "server-only";
import { neon } from "@neondatabase/serverless";
import path from "node:path";
import type { MenuItem } from "./menu";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type OrderLine = Pick<MenuItem, "id" | "name" | "price"> & {
  quantity: number;
};

export type Order = {
  id: number;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: string;
};

export type CustomerProfile = {
  id: number;
  name: string;
  email: string;
  createdAt: string;
};

export type CustomerCredentials = CustomerProfile & {
  passwordHash: string;
  passwordSalt: string;
};

type CustomerRow = {
  id: number | string;
  name: string;
  email: string;
  password_hash: string;
  password_salt: string;
  created_at: string | Date;
};

type CustomerProfileRow = Pick<CustomerRow, "id" | "name" | "email" | "created_at">;

type OrderRow = {
  id: number | string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  items: string | OrderLine[];
  total: number | string;
  status: OrderStatus;
  created_at: string | Date;
};

const postgres = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
let postgresSchema: Promise<void> | null = null;
let sqliteDatabase: Promise<import("better-sqlite3").Database> | null = null;

async function ensurePostgresSchema(): Promise<void> {
  if (!postgres) {
    throw new Error("DATABASE_URL is required for Vercel deployments. Connect a Neon database.");
  }
  if (!postgresSchema) {
    postgresSchema = (async () => {
      await postgres`CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await postgres`CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER REFERENCES customers(id),
        customer_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        items JSONB NOT NULL,
        total DOUBLE PRECISION NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
    })();
  }

  try {
    await postgresSchema;
  } catch (error) {
    postgresSchema = null;
    throw error;
  }
}

async function getSqliteDatabase(): Promise<import("better-sqlite3").Database> {
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is required for Vercel deployments. Connect a Neon database.");
  }
  if (!sqliteDatabase) {
    sqliteDatabase = (async () => {
      const [{ default: Database }, { mkdirSync }] = await Promise.all([
        import("better-sqlite3"),
        import("node:fs"),
      ]);
      const dataDirectory = path.join(process.cwd(), "data");
      mkdirSync(dataDirectory, { recursive: true });

      const database = new Database(path.join(dataDirectory, "mceat.sqlite"));
      database.pragma("journal_mode = WAL");
      database.exec(`
        CREATE TABLE IF NOT EXISTS customers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          password_salt TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_id INTEGER REFERENCES customers(id),
          customer_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          items TEXT NOT NULL,
          total REAL NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      const orderColumns = database.pragma("table_info(orders)") as Array<{ name: string }>;
      if (!orderColumns.some((column) => column.name === "customer_id")) {
        database.exec("ALTER TABLE orders ADD COLUMN customer_id INTEGER REFERENCES customers(id)");
      }

      return database;
    })();
  }
  return sqliteDatabase;
}

function createdAtString(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : value;
}

function mapCustomer(row: CustomerRow): CustomerCredentials {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    createdAt: createdAtString(row.created_at),
  };
}

function mapOrder(row: OrderRow): Order {
  return {
    id: Number(row.id),
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    notes: row.notes,
    items: typeof row.items === "string" ? JSON.parse(row.items) as OrderLine[] : row.items,
    total: Number(row.total),
    status: row.status,
    createdAt: createdAtString(row.created_at),
  };
}

export async function createCustomer(input: {
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): Promise<number> {
  if (postgres) {
    await ensurePostgresSchema();
    const [row] = await postgres`
      INSERT INTO customers (name, email, password_hash, password_salt)
      VALUES (${input.name}, ${input.email}, ${input.passwordHash}, ${input.passwordSalt})
      RETURNING id`;
    if (!row) throw new Error("Customer insert did not return an ID.");
    return Number(row.id);
  }

  const database = await getSqliteDatabase();
  const result = database
    .prepare(
      `INSERT INTO customers (name, email, password_hash, password_salt)
       VALUES (@name, @email, @passwordHash, @passwordSalt)`,
    )
    .run(input);
  return Number(result.lastInsertRowid);
}

export async function findCustomerByEmail(email: string): Promise<CustomerCredentials | null> {
  if (postgres) {
    await ensurePostgresSchema();
    const [row] = await postgres`SELECT * FROM customers WHERE email = ${email} LIMIT 1`;
    return row ? mapCustomer(row as CustomerRow) : null;
  }

  const database = await getSqliteDatabase();
  const row = database.prepare("SELECT * FROM customers WHERE email = ?").get(email) as CustomerRow | undefined;
  return row ? mapCustomer(row) : null;
}

export async function findCustomerById(id: number): Promise<CustomerProfile | null> {
  let row: CustomerProfileRow | undefined;
  if (postgres) {
    await ensurePostgresSchema();
    const [postgresRow] = await postgres`
      SELECT id, name, email, created_at FROM customers WHERE id = ${id} LIMIT 1`;
    row = postgresRow as CustomerProfileRow | undefined;
  } else {
    const database = await getSqliteDatabase();
    row = database
      .prepare("SELECT id, name, email, created_at FROM customers WHERE id = ?")
      .get(id) as typeof row;
  }

  return row
    ? {
        id: Number(row.id),
        name: row.name,
        email: row.email,
        createdAt: createdAtString(row.created_at),
      }
    : null;
}

export function isDuplicateCustomerEmail(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.message.includes("UNIQUE constraint failed: customers.email")) return true;
  return "code" in error && error.code === "23505";
}

export async function createOrder(
  input: Omit<Order, "id" | "status" | "createdAt"> & { customerId?: number | null },
): Promise<number> {
  if (postgres) {
    await ensurePostgresSchema();
    const [row] = await postgres`
      INSERT INTO orders (customer_id, customer_name, phone, email, address, notes, items, total)
      VALUES (
        ${input.customerId ?? null},
        ${input.customerName},
        ${input.phone},
        ${input.email},
        ${input.address},
        ${input.notes},
        ${JSON.stringify(input.items)}::jsonb,
        ${input.total}
      )
      RETURNING id`;
    if (!row) throw new Error("Order insert did not return an ID.");
    return Number(row.id);
  }

  const database = await getSqliteDatabase();
  const result = database
    .prepare(
      `INSERT INTO orders (customer_id, customer_name, phone, email, address, notes, items, total)
       VALUES (@customerId, @customerName, @phone, @email, @address, @notes, @items, @total)`,
    )
    .run({
      customerId: input.customerId ?? null,
      customerName: input.customerName,
      phone: input.phone,
      email: input.email,
      address: input.address,
      notes: input.notes,
      items: JSON.stringify(input.items),
      total: input.total,
    });
  return Number(result.lastInsertRowid);
}

export async function listOrders(): Promise<Order[]> {
  if (postgres) {
    await ensurePostgresSchema();
    const rows = await postgres`SELECT * FROM orders ORDER BY created_at DESC, id DESC`;
    return rows.map((row) => mapOrder(row as OrderRow));
  }

  const database = await getSqliteDatabase();
  const rows = database
    .prepare("SELECT * FROM orders ORDER BY datetime(created_at) DESC, id DESC")
    .all() as OrderRow[];
  return rows.map(mapOrder);
}

export async function listCustomerOrders(customerId: number): Promise<Order[]> {
  if (postgres) {
    await ensurePostgresSchema();
    const rows = await postgres`
      SELECT * FROM orders WHERE customer_id = ${customerId} ORDER BY created_at DESC, id DESC`;
    return rows.map((row) => mapOrder(row as OrderRow));
  }

  const database = await getSqliteDatabase();
  const rows = database
    .prepare("SELECT * FROM orders WHERE customer_id = ? ORDER BY datetime(created_at) DESC, id DESC")
    .all(customerId) as OrderRow[];
  return rows.map(mapOrder);
}

export async function isCustomerEmailTaken(email: string): Promise<boolean> {
  if (postgres) {
    await ensurePostgresSchema();
    const [row] = await postgres`SELECT 1 FROM customers WHERE email = ${email} LIMIT 1`;
    return Boolean(row);
  }

  const database = await getSqliteDatabase();
  return Boolean(database.prepare("SELECT 1 FROM customers WHERE email = ?").get(email));
}

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<boolean> {
  if (postgres) {
    await ensurePostgresSchema();
    const [row] = await postgres`UPDATE orders SET status = ${status} WHERE id = ${id} RETURNING id`;
    return Boolean(row);
  }

  const database = await getSqliteDatabase();
  const result = database.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
  return result.changes > 0;
}
