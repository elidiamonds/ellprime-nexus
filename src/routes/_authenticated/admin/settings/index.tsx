import { createFileRoute } from "@tanstack/react-router";
import { AdminShell, superAdminNav } from "@/components/admin-shell";
import { Settings } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/settings/")({
  component: () => (
    <AdminShell items={superAdminNav}>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Platform settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure global platform behavior.</p>
        <div className="mt-8 rounded-xl border border-dashed border-border p-10 text-center">
          <Settings className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">
            Backup policies, receipt templates, subscription plans and platform-wide
            configuration will live here in the next iteration.
          </p>
        </div>
      </div>
    </AdminShell>
  ),
});
