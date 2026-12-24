"use client";

import { useRef, useState } from "react";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Autoplay, Navigation } from "swiper/modules";
import { Swiper } from "swiper/react";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { ReactNode } from "react";
import type { Swiper as SwiperType } from "swiper";
import type { SwiperProps } from "swiper/react";

import "swiper/css";
import "swiper/css/navigation";

export interface CarouselShellProps {
  ariaLabel: string;
  sectionClassName?: string;
  swiperWrapperClassName?: string;
  swiperClassName?: string;
  controlsClassName?: string;
  showControls?: boolean;
  prevLabel: string;
  nextLabel: string;
  pauseLabel: string;
  resumeLabel: string;
  breakpoints: SwiperProps["breakpoints"];
  swiperProps?: Omit<
    SwiperProps,
    | "autoplay"
    | "breakpoints"
    | "children"
    | "className"
    | "modules"
    | "onBeforeInit"
    | "onInit"
    | "onSlideChange"
  >;
  autoplayDelay?: number;
  renderHeader: (controls: ReactNode) => ReactNode;
  fallback?: ReactNode;
  children: ReactNode;
}

export function CarouselShell({
  ariaLabel,
  sectionClassName,
  swiperWrapperClassName,
  swiperClassName,
  controlsClassName,
  showControls = true,
  prevLabel,
  nextLabel,
  pauseLabel,
  resumeLabel,
  breakpoints,
  swiperProps,
  autoplayDelay = 4500,
  renderHeader,
  fallback,
  children,
}: CarouselShellProps) {
  const swiperRef = useRef<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  const handleTogglePlay = () => {
    if (!swiperRef.current) return;
    if (isPlaying) {
      swiperRef.current.autoplay?.stop();
      setIsPlaying(false);
    } else {
      swiperRef.current.autoplay?.start();
      setIsPlaying(true);
    }
  };

  const controls = showControls ? (
    <div className={cn("flex items-center gap-2", controlsClassName)}>
      <Button
        size="icon"
        variant="outline"
        className="size-11 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        onClick={handleTogglePlay}
        aria-label={isPlaying ? pauseLabel : resumeLabel}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>
      <Button
        size="icon"
        variant="outline"
        className="size-11 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        disabled={isBeginning}
        onClick={() => swiperRef.current?.slidePrev()}
        aria-label={prevLabel}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </Button>
      <Button
        size="icon"
        variant="outline"
        className="size-11 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        disabled={isEnd}
        onClick={() => swiperRef.current?.slideNext()}
        aria-label={nextLabel}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </Button>
    </div>
  ) : null;

  return (
    <section
      className={cn("w-full", sectionClassName)}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      {renderHeader(controls)}
      {fallback ?? (
        <div className={swiperWrapperClassName}>
          <Swiper
            {...swiperProps}
            onBeforeInit={(swiper) => {
              swiperRef.current = swiper;
            }}
            onInit={(swiper) => {
              setIsBeginning(swiper.isBeginning);
              setIsEnd(swiper.isEnd);
            }}
            onSlideChange={(swiper) => {
              setIsBeginning(swiper.isBeginning);
              setIsEnd(swiper.isEnd);
            }}
            autoplay={{
              delay: autoplayDelay,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            modules={[Navigation, Autoplay]}
            breakpoints={breakpoints}
            className={swiperClassName}
          >
            {children}
          </Swiper>
        </div>
      )}
    </section>
  );
}
