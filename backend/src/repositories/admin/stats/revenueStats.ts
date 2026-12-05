import { BookingsModel } from "../../../models/bookingModel";
import { SubscriptionPaymentModel } from "../../../models/subscriptionPaymentModel";
import { AdminStats } from "../interface/IAdminManageRepository";

export const MONTHS_OF_REVENUE = 6;

type MonthlyRow = { _id: { y: number; m: number }; total: number };

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

const byMonth = { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } };

/** Paid subscription + ticket revenue: all-time totals and per-month totals since `since`. */
export const loadRevenue = (since: Date) =>
  Promise.all([
    SubscriptionPaymentModel.aggregate<{ total: number }>([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    BookingsModel.aggregate<{ total: number }>([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),
    SubscriptionPaymentModel.aggregate<MonthlyRow>([
      { $match: { status: "paid", createdAt: { $gte: since } } },
      { $group: { _id: byMonth, total: { $sum: "$amount" } } },
    ]),
    BookingsModel.aggregate<MonthlyRow>([
      { $match: { paymentStatus: "paid", createdAt: { $gte: since } } },
      { $group: { _id: byMonth, total: { $sum: "$totalAmount" } } },
    ]),
  ]);

/** Builds the revenue block, filling months with no payments with 0. */
export const buildRevenue = (
  now: Date,
  [subscriptionTotals, ticketTotals, subscriptionMonthly, ticketMonthly]: Awaited<
    ReturnType<typeof loadRevenue>
  >
): AdminStats["revenue"] => {
  const totalFor = (rows: MonthlyRow[], key: string) =>
    rows.find((row) => monthKey(row._id.y, row._id.m) === key)?.total ?? 0;

  const monthly: AdminStats["revenue"]["monthly"] = [];
  for (let offset = MONTHS_OF_REVENUE - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = monthKey(date.getFullYear(), date.getMonth() + 1);
    monthly.push({
      month: key,
      subscriptions: totalFor(subscriptionMonthly, key),
      tickets: totalFor(ticketMonthly, key),
    });
  }

  const subscriptions = subscriptionTotals[0]?.total ?? 0;
  const tickets = ticketTotals[0]?.total ?? 0;
  return { currency: "inr", subscriptions, tickets, total: subscriptions + tickets, monthly };
};
