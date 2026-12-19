import "server-only";
import nodemailer from "nodemailer";
import type { OrderLine } from "./orders";

type ConfirmationEmail = {
  orderId: number;
  customerName: string;
  email: string;
  items: OrderLine[];
  total: number;
};

export type EmailResult =
  | { sent: true }
  | { sent: false; reason: "not_configured" | "failed" };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendOrderConfirmation(email: ConfirmationEmail): Promise<EmailResult> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "587");
  const username = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;

  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !username || !password || !from) {
    return { sent: false, reason: "not_configured" };
  }

  const itemRows = email.items
    .map((item) => `<li>${item.quantity} × ${escapeHtml(item.name)} — $${(item.price * item.quantity).toFixed(2)}</li>`)
    .join("");
  const itemLines = email.items
    .map((item) => `${item.quantity} x ${item.name} - $${(item.price * item.quantity).toFixed(2)}`)
    .join("\n");
  const safeName = escapeHtml(email.customerName);

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: { user: username, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transporter.sendMail({
      from,
      to: email.email,
      subject: `McEat order #${email.orderId} is confirmed`,
      text: `Hi ${email.customerName},\n\nThanks for ordering with McEat. We have your order #${email.orderId}.\n\n${itemLines}\n\nTotal: $${email.total.toFixed(2)}\n\nSee you soon!\nThe McEat team`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#20201c"><p style="color:#e64935;font-weight:bold;letter-spacing:2px">McEAT</p><h1>Thanks for your order, ${safeName}!</h1><p>Your order <strong>#${email.orderId}</strong> is in the kitchen.</p><ul style="padding-left:20px;line-height:2">${itemRows}</ul><p style="border-top:1px solid #e6e2d9;padding-top:16px"><strong>Total: $${email.total.toFixed(2)}</strong></p><p>We can’t wait to make this for you.</p><p>The McEat team</p></div>`,
    });
    return { sent: true };
  } catch (error) {
    console.error("Could not send McEat order confirmation email:", error);
    return { sent: false, reason: "failed" };
  }
}
