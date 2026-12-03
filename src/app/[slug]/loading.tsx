import React from "react";
import { Header } from "@/components/Header";

export default function StoreLoading() {
  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col">
      <Header />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">
        <div className="h-5 w-44 bg-stone-200 rounded animate-pulse" />

        {/* Store header card skeleton */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-5 sm:p-7 space-y-4 animate-pulse">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="w-20 h-20 rounded-2xl bg-stone-200 shrink-0" />
            <div className="flex-1 space-y-2 w-full">
              <div className="h-6 bg-stone-200 rounded w-2/3 max-w-sm" />
              <div className="h-4 bg-stone-100 rounded w-1/2 max-w-xs" />
              <div className="h-3 bg-stone-100 rounded w-full max-w-lg" />
            </div>
          </div>
        </div>

        {/* Products skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden animate-pulse"
            >
              <div className="aspect-square bg-stone-200" />
              <div className="p-3 space-y-2">
                <div className="h-4 bg-stone-200 rounded w-3/4" />
                <div className="h-3 bg-stone-100 rounded w-full" />
                <div className="h-8 bg-emerald-100 rounded-xl w-full mt-2" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
