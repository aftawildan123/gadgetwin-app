"use client";

import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function KpiSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="gw-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-7 rounded-xl" />
          </div>
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`gw-card p-5 space-y-4 ${className}`}>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-3 w-32" />
      <div className="flex items-end gap-2 h-[220px] pt-4">
        {[40, 65, 50, 80, 55, 70, 45, 90, 60, 75, 50, 85].map((h, i) => (
          <div key={i} className="flex-1 h-full flex items-end">
            <div className="w-full" style={{ height: `${h}%` }}>
              <Skeleton className="w-full h-full rounded-t-md rounded-b-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <KpiSkeletonGrid count={4} />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-4">
          <ChartSkeleton />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="gw-card p-5 flex items-center gap-5">
              <Skeleton className="w-32 h-32 rounded-full shrink-0" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
            <div className="gw-card p-5 space-y-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-2.5 w-full rounded-full" />
              <Skeleton className="h-2.5 w-3/4 rounded-full" />
            </div>
          </div>
        </div>
        <div className="xl:col-span-4 space-y-4">
          <div className="gw-card p-5 space-y-3">
            <Skeleton className="h-4 w-36" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
          <div className="gw-card p-5 space-y-3">
            <Skeleton className="h-4 w-44" />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StockCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="gw-card overflow-hidden">
          <Skeleton className="h-48 w-full rounded-none" />
          <div className="p-4 space-y-2.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-5 w-20 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
            </div>
          </div>
          <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-1.5">
            <Skeleton className="h-8 rounded-xl" />
            <Skeleton className="h-8 rounded-xl" />
            <Skeleton className="h-8 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="py-3.5 px-4">
              <Skeleton
                className={`h-3.5 ${
                  c === 0 ? "w-20" : c === cols - 1 ? "w-24 ml-auto" : "w-full max-w-[180px]"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
