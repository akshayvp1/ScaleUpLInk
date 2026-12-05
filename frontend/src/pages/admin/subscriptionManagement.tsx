import { Card } from "../../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { DataState, PaginationBar, StatusBadge } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminSubscriptionPayment } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { formatCurrency, formatDate } from "../../lib/format";

const PLAN_LABEL: Record<AdminSubscriptionPayment["plan"], string> = {
  monthly: "Monthly",
  yearly: "Yearly",
};

const isCurrent = (payment: AdminSubscriptionPayment) =>
  Boolean(payment.periodEnd && new Date(payment.periodEnd) > new Date());

const SubscriptionManagement = () => {
  const list = useAdminList(adminService.listSubscriptionPayments);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Subscriptions"
        description={`Paid premium plans (${list.total.toLocaleString()} payments). Monthly ₹199 · Yearly ₹999.`}
      />

      <DataState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={() => void list.reload()}
        emptyTitle="No subscription payments yet"
        emptyDescription="Payments will appear here once members upgrade to Premium."
      >
        {/* Mobile */}
        <div className="space-y-3 md:hidden">
          {list.items.map((payment) => (
            <Card key={payment._id} className="space-y-2 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={payment.userId?.name} src={payment.userId?.profileImage} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{payment.userId?.name ?? "Deleted user"}</p>
                  <p className="truncate text-xs text-muted-foreground">{payment.userId?.email}</p>
                </div>
                <p className="font-semibold">{formatCurrency(payment.amount)}</p>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {PLAN_LABEL[payment.plan]} · paid {formatDate(payment.createdAt)}
                </span>
                {isCurrent(payment) ? <StatusBadge tone="success">Active</StatusBadge> : <StatusBadge tone="neutral">Expired</StatusBadge>}
              </div>
            </Card>
          ))}
        </div>

        {/* Desktop */}
        <Card className="hidden overflow-hidden p-0 md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Paid on</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((payment) => (
                <TableRow key={payment._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={payment.userId?.name} src={payment.userId?.profileImage} className="size-9" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{payment.userId?.name ?? "Deleted user"}</p>
                        <p className="truncate text-xs text-muted-foreground">{payment.userId?.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{PLAN_LABEL[payment.plan] ?? payment.plan}</TableCell>
                  <TableCell className="font-medium tabular-nums">{formatCurrency(payment.amount)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(payment.createdAt)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(payment.periodStart)} – {formatDate(payment.periodEnd)}
                  </TableCell>
                  <TableCell>
                    {isCurrent(payment) ? <StatusBadge tone="success">Active</StatusBadge> : <StatusBadge tone="neutral">Expired</StatusBadge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>
    </div>
  );
};

export default SubscriptionManagement;
