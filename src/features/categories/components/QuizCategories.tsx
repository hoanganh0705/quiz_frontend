"use client";

import Image from "next/image";
import Link from "next/link";

import { Compass } from "lucide-react";
import { SwiperSlide } from "swiper/react";

import { CarouselShell } from "@/components/ui/CarouselShell";

interface CategoryCardProps {
  categoryId: string;
  name: string;
  description?: string | null;
  slug: string;
  imageUrl?: string | null;
}

const CATEGORY_BREAKPOINTS = {
  0: {
    slidesPerView: 1.2,
    spaceBetween: 12,
  },
  480: {
    slidesPerView: 2.1,
    spaceBetween: 14,
  },
  768: {
    slidesPerView: 3.1,
    spaceBetween: 16,
  },
  1024: {
    slidesPerView: 4,
    spaceBetween: 20,
  },
};

function CategoryCard({
  categoryId,
  name,
  imageUrl,
  isPriority = false,
}: CategoryCardProps & { isPriority?: boolean }) {
  return (
    <Link
      href={`/quizzes?categoryId=${encodeURIComponent(categoryId)}`}
      className="group flex h-52 w-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-sm brutal-press"
    >
      <div className="relative flex-1 w-full overflow-hidden border-b-2 border-border bg-muted">
        <Image
          src={imageUrl || "/placeholder.svg"}
          alt={`${name} Quiz Background`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 40vw, 25vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          priority={isPriority}
        />
      </div>

      {/* Crisp Neo-Brutalist Editorial Footer Bar */}
      <div className="flex items-center justify-between gap-2 bg-card px-4 py-3">
        <span className="font-display text-base font-extrabold tracking-tight text-foreground truncate group-hover:text-brand transition-colors">
          {name}
        </span>
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-border bg-background text-sm font-extrabold text-foreground transition-colors group-hover:bg-brutal-yellow group-hover:text-sidebar-accent-foreground">
          →
        </span>
      </div>
    </Link>
  );
}

export default function QuizCategories({
  categories,
}: {
  categories: CategoryCardProps[];
}) {
  return (
    <CarouselShell
      ariaLabel="Quiz categories carousel"
      sectionClassName="max-w-full overflow-hidden"
      swiperWrapperClassName="w-full overflow-x-hidden px-1 sm:px-2"
      swiperClassName="w-full max-w-full pt-2! pb-3! px-1.5!"
      prevLabel="Previous category"
      nextLabel="Next category"
      pauseLabel="Pause carousel auto-play"
      resumeLabel="Resume carousel auto-play"
      breakpoints={CATEGORY_BREAKPOINTS}
      swiperProps={{
        watchOverflow: true,
        centerInsufficientSlides: true,
      }}
      renderHeader={(controls) => (
        <div className="flex items-center justify-between mb-5 px-1 sm:px-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-border bg-accent text-foreground brutal-shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Quiz Categories
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Browse arenas tailored to your curiosity and passions
              </p>
            </div>
          </div>
          {controls}
        </div>
      )}
    >
      {(categories ?? []).map((category, index) => (
        <SwiperSlide key={category.categoryId} className="min-w-0 max-w-full">
          <CategoryCard
            categoryId={category.categoryId}
            name={category.name}
            slug={category.slug}
            imageUrl={category.imageUrl}
            isPriority={index < 2}
          />
        </SwiperSlide>
      ))}
    </CarouselShell>
  );
}
