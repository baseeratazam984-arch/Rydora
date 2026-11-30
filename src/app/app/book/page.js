import { Suspense } from "react";
import BookRideForm from "@/components/passenger/BookRideForm";
import { SkeletonCard } from "@/components/ui/data-display";

export default function BookRidePage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <SkeletonCard rows={8} />
          <SkeletonCard rows={6} />
        </div>
      }
    >
      <BookRideForm />
    </Suspense>
  );
}
