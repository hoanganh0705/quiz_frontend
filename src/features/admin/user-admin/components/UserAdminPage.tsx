"use client";

import * as React from "react";
import Link from "next/link";

import {
  ArrowRight,
  CheckCircle2,
  Flame,
  KeyRound,
  MoreVertical,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  UserPlus,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAdminUserList } from "@/features/admin/hooks/useAdminUserList";

import { ConfirmDialog } from "@/components/primitives/ConfirmDialog/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import {
  DATA_TABLE_TBODY_CLASS,
  DATA_TABLE_THEAD_ROW_CLASS,
  DATA_TABLE_TR_CLASS,
  DataTableContainer,
  DataTableSearchInput,
  DataTableStatusPill,
  DataTableToolbar,
} from "@/components/ui/DataTableShell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { OffsetPagination } from "@/components/ui/Pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatShortDate as formatDate } from "@/shared/utils/date-utils";

import type { AdminUserDto } from "@/features/admin/services/user-admin.service";

export function UserAdminPage() {
  const {
    users,
    pagination,
    isLoading,
    query,
    setSearch,
    setRole,
    setPage,
    createUser,
    updateRole,
    removeUser,
    refresh,
    error: listError,
  } = useAdminUserList();

  const toast = useToast();
  const { push } = toast;
  const lastListErrorRef = React.useRef<unknown>(null);

  React.useEffect(() => {
    if (!listError) {
      lastListErrorRef.current = null;
      return;
    }
    if (lastListErrorRef.current === listError) return;
    lastListErrorRef.current = listError;
    pushErrorToast(toast, listError, "Couldn't load users");
  }, [listError, toast]);

  // Local state for modals
  const [createOpen, setCreateOpen] = React.useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<AdminUserDto | null>(
    null,
  );

  // Create form state
  const [createUsername, setCreateUsername] = React.useState("");
  const [createEmail, setCreateEmail] = React.useState("");
  const [createPassword, setCreatePassword] = React.useState("");
  const [createDisplayName, setCreateDisplayName] = React.useState("");
  const [createRole, setCreateRole] = React.useState<
    "user" | "moderator" | "admin"
  >("user");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Role edit state
  const [targetRole, setTargetRole] = React.useState<
    "user" | "moderator" | "admin"
  >("user");

  // Search input debounce/local
  const [searchInput, setSearchInput] = React.useState(query.search ?? "");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearch("");
  };

  const handleOpenCreate = () => {
    setCreateUsername("");
    setCreateEmail("");
    setCreatePassword("");
    setCreateDisplayName("");
    setCreateRole("user");
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !createUsername.trim() ||
      !createEmail.trim() ||
      !createPassword.trim()
    ) {
      push({
        title: "Validation error",
        body: "Please fill in all required fields.",
        durationMs: 4000,
        variant: "warning",
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await createUser({
        username: createUsername.trim(),
        email: createEmail.trim(),
        password: createPassword.trim(),
        displayName: createDisplayName.trim() || undefined,
        role: createRole,
        isVerified: true,
      });
      push({
        title: "User created",
        body: `User "${createUsername.trim()}" has been created successfully.`,
        durationMs: 5000,
        variant: "success",
      });
      setCreateOpen(false);
    } catch (err) {
      pushErrorToast(toast, err, "Creation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenRoleEdit = (user: AdminUserDto) => {
    setSelectedUser(user);
    setTargetRole(user.role);
    setRoleDialogOpen(true);
  };

  const handleRoleSubmit = async () => {
    if (!selectedUser) return;
    try {
      setIsSubmitting(true);
      await updateRole(selectedUser.userId, targetRole);
      push({
        title: "Role updated",
        body: `Role for ${selectedUser.username} set to "${targetRole}".`,
        durationMs: 4000,
        variant: "success",
      });
      setRoleDialogOpen(false);
    } catch (err) {
      pushErrorToast(toast, err, "Update failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDelete = (user: AdminUserDto) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteSubmit = async () => {
    if (!selectedUser) return;
    try {
      setIsSubmitting(true);
      await removeUser(selectedUser.userId);
      push({
        title: "User deleted",
        body: `Account for ${selectedUser.username} has been soft-deleted.`,
        durationMs: 4000,
        variant: "success",
      });
      setDeleteDialogOpen(false);
    } catch (err) {
      pushErrorToast(toast, err, "Action failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full text-foreground p-4 md:p-8 lg:p-12 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-border pb-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Users
          </h1>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="h-10 rounded-full gap-2 px-5 shrink-0 self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add User</span>
        </Button>
      </div>

      {/* Bento Sub-Banner for Fine-Grained Role Flow */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border-2 border-border bg-brutal-yellow-soft brutal-shadow-xs text-foreground">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground">
            <KeyRound className="size-4 stroke-[2.4]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-extrabold truncate">
              Role &amp; Permission Granular Moderation
            </p>
            <p className="text-xs text-foreground-secondary truncate">
              Need to grant individual admin rights such as category or comment moderation?
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          asChild
          className="shrink-0 gap-1.5 rounded-full bg-card hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        >
          <Link href="/admin/users/roles">
            <span>Manage roles &amp; permissions</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>

      {/* Integrated User Table Surface */}
      <DataTableContainer aria-label="User management list">
        <DataTableToolbar>
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 relative flex items-center min-w-60"
          >
            <DataTableSearchInput
              value={searchInput}
              onChange={setSearchInput}
              onClear={handleClearSearch}
              placeholder="Search by username, email, or name…"
              ariaLabel="Search users by username, email, or name"
              clearAriaLabel="Clear search input"
              className="sm:max-w-md"
            />
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            <Select
              value={query.role ?? "all"}
              onValueChange={(val) =>
                setRole(
                  val === "all"
                    ? undefined
                    : (val as "user" | "moderator" | "admin"),
                )
              }
            >
              <SelectTrigger
                className="h-10 w-36 rounded-full font-bold text-xs"
                aria-label="Filter by role"
              >
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="moderator">Moderator</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              onClick={() => refresh()}
              aria-label="Refresh user list"
              className="size-10 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
            >
              <RefreshCw className="size-4" />
            </Button>
          </div>
        </DataTableToolbar>

        {isLoading ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={DATA_TABLE_THEAD_ROW_CLASS}>
                  <th scope="col" className="px-4 py-3.5">User</th>
                  <th scope="col" className="px-4 py-3.5">Display Name</th>
                  <th scope="col" className="px-4 py-3.5">Role</th>
                  <th scope="col" className="px-4 py-3.5">Status</th>
                  <th scope="col" className="px-4 py-3.5">Streak</th>
                  <th scope="col" className="px-4 py-3.5">Joined</th>
                  <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={DATA_TABLE_TBODY_CLASS}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="py-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-full shrink-0" />
                        <div className="space-y-1.5 min-w-0">
                          <Skeleton className="h-4 w-28 rounded" />
                          <Skeleton className="h-3 w-40 rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-24 rounded" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-12 rounded" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-20 rounded font-mono" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Skeleton className="size-8 rounded-md ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : users.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={UserIcon}
              title={
                searchInput || query.role
                  ? "No matching users"
                  : "No users found"
              }
              description={
                searchInput || query.role
                  ? "No user accounts match your search or filter parameters."
                  : "No user accounts have been created yet."
              }
              actions={
                searchInput || query.role
                  ? [
                      {
                        label: "Clear filters",
                        onClick: () => {
                          handleClearSearch();
                          setRole(undefined);
                        },
                        variant: "outline",
                      },
                    ]
                  : [
                      {
                        label: "Add User",
                        onClick: handleOpenCreate,
                        variant: "default",
                      },
                    ]
              }
              size="md"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={DATA_TABLE_THEAD_ROW_CLASS}>
                  <th scope="col" className="px-4 py-3.5">
                    User
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Display Name
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Streak
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Joined
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={DATA_TABLE_TBODY_CLASS}>
                {users.map((u) => (
                  <tr key={u.userId} className={DATA_TABLE_TR_CLASS}>
                    {/* User Identity */}
                    <th scope="row" className="px-4 py-3.5 font-normal text-left">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-full bg-brutal-cyan border-2 border-border flex items-center justify-center font-extrabold text-xs text-sidebar-accent-foreground shrink-0 select-none">
                          {u.displayName
                            ? u.displayName.charAt(0).toUpperCase()
                            : u.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground truncate">
                            {u.username}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </th>

                    {/* Display Name */}
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {u.displayName || "—"}
                    </td>

                    {/* Role Badge */}
                    <td className="px-4 py-3.5">
                      {u.role === "admin" ? (
                        <DataTableStatusPill tone="yellow">
                          <ShieldCheck className="size-3.5" /> Admin
                        </DataTableStatusPill>
                      ) : u.role === "moderator" ? (
                        <DataTableStatusPill tone="cyan">
                          <Shield className="size-3.5" /> Moderator
                        </DataTableStatusPill>
                      ) : (
                        <DataTableStatusPill tone="muted">
                          User
                        </DataTableStatusPill>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="px-4 py-3.5">
                      {u.isVerified ? (
                        <DataTableStatusPill tone="emerald">
                          <CheckCircle2 className="size-3.5" /> Verified
                        </DataTableStatusPill>
                      ) : (
                        <DataTableStatusPill tone="amber">
                          Pending
                        </DataTableStatusPill>
                      )}
                    </td>

                    {/* Streak */}
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="size-3.5 text-warning shrink-0" />
                        {u.currentStreak}d
                      </span>
                    </td>

                    {/* Joined Date */}
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {formatDate(u.createdAt)}
                    </td>

                    {/* Actions Menu */}
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                            aria-label={`Open actions menu for ${u.username}`}
                          >
                            <MoreVertical className="size-4" />
                            <span className="sr-only">Open actions menu for {u.username}</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={() => handleOpenRoleEdit(u)}
                          >
                            <Shield className="size-4 mr-2" /> Change Role
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/admin/users/roles?userId=${encodeURIComponent(u.userId)}`}
                            >
                              <KeyRound className="size-4 mr-2" /> Permissions
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/admin/achievements/users/${encodeURIComponent(u.userId)}`}
                            >
                              <Shield className="size-4 mr-2" /> Achievements
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleOpenDelete(u)}
                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                          >
                            <Trash2 className="size-4 mr-2" /> Delete User
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination && pagination.total > 0 && (
          <OffsetPagination
            page={pagination.page}
            totalPages={Math.max(1, Math.ceil(pagination.total / pagination.limit))}
            totalItems={pagination.total}
            itemLabel="users"
            onPageChange={setPage}
            isLoading={isLoading}
            className="border-t-2 border-border bg-accent/40 px-4 py-3"
          />
        )}
      </DataTableContainer>

      {/* Modal: Create User */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-112.5">
          <form onSubmit={handleCreateSubmit}>
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>
                Create a new user account with initial role and pre-verified
                email credentials.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="create-username">
                  Username <span className="text-destructive" aria-hidden>*</span>
                </Label>
                <Input
                  id="create-username"
                  value={createUsername}
                  onChange={(e) => setCreateUsername(e.target.value)}
                  placeholder="e.g. trivia_king"
                  required
                  aria-required="true"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-email">
                  Email Address <span className="text-destructive" aria-hidden>*</span>
                </Label>
                <Input
                  id="create-email"
                  type="email"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="user@example.com"
                  required
                  aria-required="true"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-password">
                  Initial Password <span className="text-destructive" aria-hidden>*</span>
                </Label>
                <Input
                  id="create-password"
                  type="password"
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  aria-required="true"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-display-name">
                  Display Name (Optional)
                </Label>
                <Input
                  id="create-display-name"
                  value={createDisplayName}
                  onChange={(e) => setCreateDisplayName(e.target.value)}
                  placeholder="Public name shown on profile"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-role">System Role</Label>
                <Select
                  value={createRole}
                  onValueChange={(val) =>
                    setCreateRole(val as "user" | "moderator" | "admin")
                  }
                >
                  <SelectTrigger id="create-role" aria-label="Initial role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User (Standard Player)</SelectItem>
                    <SelectItem value="moderator">
                      Moderator (Content &amp; Reviews)
                    </SelectItem>
                    <SelectItem value="admin">
                      Admin (Full Privileges)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating…" : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Change Role */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent className="sm:max-w-100">
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>
              Assign a new system role to{" "}
              <strong>{selectedUser?.username}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-3">
            <Label htmlFor="edit-role">Role Assignment</Label>
            <Select
              value={targetRole}
              onValueChange={(val) =>
                setTargetRole(val as "user" | "moderator" | "admin")
              }
            >
              <SelectTrigger id="edit-role" aria-label="Role assignment">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="moderator">Moderator</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRoleDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleRoleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Updating…" : "Save Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Delete User Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        kind="destructive-permanent"
        entityLabel={selectedUser?.username}
        confirmLabel={isSubmitting ? "Deleting…" : "Confirm Delete"}
        loading={isSubmitting}
        onConfirm={() => {
          void handleDeleteSubmit();
        }}
        onCancel={() => {
          if (!isSubmitting) setDeleteDialogOpen(false);
        }}
      />
    </div>
  );
}
