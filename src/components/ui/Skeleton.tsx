"use client";

import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function KpiSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-4 rounded-md" />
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
    <div className={`bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4 ${className}`}>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-3 w-32" />
      <div className="flex items-end gap-2 h-[200px] pt-4">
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

export function StockCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden"
        >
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
          <div className="px-4 pb-4 pt-2 border-t border-[#F1F5F9] grid grid-cols-3 gap-1.5">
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
