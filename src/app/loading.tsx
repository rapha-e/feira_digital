import React from "react";
import { Header } from "@/components/Header";

export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <Header />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5">
        {/* Hero skeleton */}
        <div className="h-40 sm:h-44 rounded-3xl bg-stone-200/80 animate-pulse" />

        {/* Filters skeleton */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="h-10 flex-1 bg-stone-100 rounded-xl animate-pulse" />
            <div className="h-10 sm:w-64 bg-stone-100 rounded-xl animate-pulse" />
            <div className="h-10 w-24 bg-emerald-100 rounded-xl animate-pulse" />
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-8 w-28 bg-stone-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>

        {/* Cards grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-3 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-stone-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-stone-200 rounded w-3/4" />
                  <div className="h-3 bg-stone-100 rounded w-1/2" />
                </div>
              </div>
              <div className="h-3 bg-stone-100 rounded w-full" />
              <div className="h-3 bg-stone-100 rounded w-5/6" />
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="aspect-square rounded-xl bg-stone-100" />
                <div className="aspect-square rounded-xl bg-stone-100" />
                <div className="aspect-square rounded-xl bg-stone-100" />
              </div>
              <div className="flex gap-2 pt-2">
                <div className="h-9 flex-1 bg-stone-200 rounded-xl" />
                <div className="h-9 flex-1 bg-emerald-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
