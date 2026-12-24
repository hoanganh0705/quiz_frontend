"use client";

import QuizCategories from "@/features/categories/components/QuizCategories";
import { HowItWorks } from "@/features/marketing";
import RecentlyPlayedSection from "@/features/users/components/RecentlyPlayedSection";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { HomeArenaSplit } from "./HomeArenaSplit";
import { HomeExploreStage } from "./HomeExploreStage";
import { HomeHeroSection } from "./HomeHeroSection";
import { RecentWinnersRail } from "./RecentWinnersRail";

import type { Category } from "@/features/categories/types";
import type {
  LeaderboardEntryDto,
  PopularQuizItemDto,
  QuizListItemDto,
  RecentWinnersResponseDto,
  TrendingQuizItemDto,
} from "@/lib/api/generated/schemas";

export interface HomePageProps {
  categories: Category[];
  featured?: readonly QuizListItemDto[];
  trending?: readonly TrendingQuizItemDto[];
  popular?: readonly PopularQuizItemDto[];
  recentWinners?: RecentWinnersResponseDto | null;
  topPlayers?: readonly LeaderboardEntryDto[];
}

export function HomePage({
  categories,
  featured,
  trending,
  popular,
  recentWinners,
  topPlayers,
}: HomePageProps): React.ReactElement {
  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} overflow-x-hidden space-y-12 md:space-y-14`}
    >
      {/* 1. Bento Spotlight Hero (CTAs, Quick Topics & #1 Spotlight Poster) */}
      <HomeHeroSection
        featuredQuiz={featured?.[0] ?? null}
        categories={categories}
      />

      {/* 2. Resumption Hook (authenticated returning players jump right back in) */}
      <RecentlyPlayedSection />

      {/* 3. Live Momentum & Social Proof (Recent XP Winners right below the hero) */}
      <RecentWinnersRail data={recentWinners} />

      {/* 4. Unified "Explore Quizzes" Stage (Featured / Trending / Popular + Difficulty) */}
      <HomeExploreStage
        featured={featured}
        trending={trending}
        popular={popular}
      />

      {/* 5. Competitive Arena Split (Top Champions + Daily Challenge & Live Battles) */}
      <HomeArenaSplit topPlayers={topPlayers} />

      {/* 6. Visual Category Arenas */}
      <QuizCategories categories={categories} />

      {/* 7. Compact Platform Primer */}
      <HowItWorks />
    </div>
  );
}
