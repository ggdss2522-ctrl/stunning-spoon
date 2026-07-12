"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { BarChart3 } from "lucide-react";
import { ActivityTimeline } from "@/components/intelligence/ActivityTimeline";
import { B2RoleDistribution } from "@/components/intelligence/B2RoleDistribution";
import { CategoryBreakdown } from "@/components/intelligence/CategoryBreakdown";
import { ClusterGrid } from "@/components/intelligence/ClusterGrid";
import { RunSnapshotButton } from "@/components/intelligence/RunSnapshotButton";
import { SpecDepthHistogram } from "@/components/intelligence/SpecDepthHistogram";
import { useSnapshots, useSnapshotReport } from "@/lib/queries";
import type { IssueSummary } from "@vibe-coding-starter-kit/shared";

export default function DashboardPage() {
  const { data: snapshots = [], isLoading: loadingSnapshots, error: snapshotsError } = useSnapshots();
  const latest = snapshots.find((s) => s.status === "complete");
  const { data: report, isLoading: loadingReport, error: reportError } = useSnapshotReport(latest?.snapshot_id);

  if (loadingSnapshots || loadingReport) {
    return (
      <div className="space-y-8">
        <div className="border-b border-border pb-5">
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (snapshotsError || reportError) {
    return <ErrorState error={snapshotsError ?? reportError} />;
  }

  if (!latest || !report) {
    return (
      <div className="space-y-6">
        <div className="animate-fade-in border-b border-border pb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="page-title">Issue Intelligence</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Analyze the demand-side-ai issue backlog — themes, specs, and B2 positioning.
            </p>
          </div>
          <RunSnapshotButton />
        </div>
        <EmptyState
          icon={BarChart3}
          title="No snapshots yet"
          description="Run a snapshot to embed, classify, and cluster the issue backlog."
        />
      </div>
    );
  }

  const issuesByCluster: Record<string, IssueSummary[]> = {};
  report.top_specs.forEach((s) => {
    if (!issuesByCluster[s.cluster_id]) issuesByCluster[s.cluster_id] = [];
    issuesByCluster[s.cluster_id].push(s);
  });

  const fmtId = latest.snapshot_id.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/, "$1-$2-$3 $4:$5");

  return (
    <div className="space-y-8">
      <div className="animate-fade-in border-b border-border pb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Issue Intelligence</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            {report.repo} · {report.total_issues} issues · snapshot {fmtId}
          </p>
        </div>
        <RunSnapshotButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Issues", value: report.total_issues },
          { label: "Open Issues", value: report.open_issues },
          { label: "Theme Clusters", value: report.clusters.filter((c) => c.cluster_id !== "unclustered").length },
        ].map((stat, i) => (
          <div key={stat.label} className={`rounded-lg border border-border px-4 py-3 animate-fade-in-up stagger-${i + 1}`}>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <ClusterGrid clusters={report.clusters} snapshotId={latest.snapshot_id} issuesByCluster={issuesByCluster} />

      <div className="grid gap-6 lg:grid-cols-2">
        <CategoryBreakdown data={report.category_breakdown} />
        <B2RoleDistribution data={report.b2_role_distribution} />
      </div>

      <ActivityTimeline data={report.activity_timeline} />
      <SpecDepthHistogram data={report.spec_depth_histogram} />
    </div>
  );
}
