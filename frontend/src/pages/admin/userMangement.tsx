import { useState } from "react";
import { Ban, Crown, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { DataState, ListToolbar, PaginationBar, StatusBadge } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminUser } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { getErrorMessage } from "../../lib/apiError";
import { formatDate } from "../../lib/format";

const ROLE_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "entrepreneur", label: "Entrepreneurs" },
  { value: "investor", label: "Investors" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
  { value: "premium", label: "Premium" },
];

const isPremium = (user: AdminUser) =>
  Boolean(user.subscription?.currentPeriodEnd && new Date(user.subscription.currentPeriodEnd) > new Date());

const UserManagement = () => {
  const list = useAdminList(adminService.listUsers);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [saving, setSaving] = useState(false);

  const targetBlocked = target?.isActive === false;

  const toggleBlock = async () => {
    if (!target) return;
    const block = !targetBlocked;
    setSaving(true);
    try {
      await adminService.setUserBlocked(target._id, block);
      list.updateItem((user) => user._id === target._id, (user) => ({ ...user, isActive: !block }));
      toast.success(block ? `${target.name} has been blocked` : `${target.name} has been unblocked`);
      setTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't update the user."));
    } finally {
      setSaving(false);
    }
  };

  const actionButton = (user: AdminUser) => {
    const blocked = user.isActive === false;
    return (
      <Button size="sm" variant={blocked ? "outline" : "destructive"} onClick={() => setTarget(user)}>
        {blocked ? <ShieldCheck /> : <Ban />} {blocked ? "Unblock" : "Block"}
      </Button>
    );
  };

  const statusBadges = (user: AdminUser) => (
    <div className="flex flex-wrap gap-1">
      {user.isActive === false ? <StatusBadge tone="danger">Blocked</StatusBadge> : <StatusBadge tone="success">Active</StatusBadge>}
      {isPremium(user) && (
        <StatusBadge tone="warning">
          <Crown className="size-3" /> Premium
        </StatusBadge>
      )}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader title="Users" description="Search members, check their plan and block accounts that break the rules." />

      <ListToolbar
        search={list.search}
        onSearchChange={list.setSearch}
        placeholder="Search by name or email"
        total={list.total}
        filters={[
          { label: "Role", value: list.role, onChange: list.setRole, options: ROLE_OPTIONS },
          { label: "Status", value: list.status, onChange: list.setStatus, options: STATUS_OPTIONS },
        ]}
      />

      <DataState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={() => void list.reload()}
        emptyTitle="No users found"
      >
        {/* Mobile: cards */}
        <div className="space-y-3 md:hidden">
          {list.items.map((user) => (
            <Card key={user._id} className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.name} src={user.profileImage} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs capitalize text-muted-foreground">
                    {user.role} · joined {formatDate(user.createdAt)}
                  </p>
                  {statusBadges(user)}
                </div>
                {actionButton(user)}
              </div>
            </Card>
          ))}
        </div>

        {/* Desktop: table */}
        <Card className="hidden overflow-hidden p-0 md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((user) => (
                <TableRow key={user._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={user.name} src={user.profileImage} className="size-9" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{user.role}</TableCell>
                  <TableCell>{statusBadges(user)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                  <TableCell className="text-right">{actionButton(user)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={targetBlocked ? `Unblock ${target?.name}?` : `Block ${target?.name}?`}
        description={
          targetBlocked
            ? "They will be able to sign in and use the platform again."
            : "They will be signed out immediately and won't be able to sign in until you unblock them."
        }
        confirmLabel={targetBlocked ? "Unblock" : "Block user"}
        destructive={!targetBlocked}
        loading={saving}
        onConfirm={() => void toggleBlock()}
      />
    </div>
  );
};

export default UserManagement;
