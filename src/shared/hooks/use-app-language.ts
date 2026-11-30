"use client";

import { useCallback, useMemo } from "react";

import { useLocalStorage } from "@/shared/hooks/use-local-storage";

interface StoredLocaleSettings {
  locale?: {
    language?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

const DEFAULT_LOCALE_SETTINGS: StoredLocaleSettings = {
  locale: {
    language: "en",
  },
};

type Translations = Record<string, Record<string, string>>;

const translations: Translations = {
  en: {
    exploreQuizzes: "Explore Quizzes",
    searchPlaceholder: "Search quizzes, categories, creators...",
    heroTitle: "Your Quiz Adventure Starts Here:",
    heroSubtitle:
      "Build engaging quizzes, challenge others, and earn rewards for your knowledge.",
    createQuiz: "Create Quiz",
    joinContest: "Join Contest",
    recentlyPlayed: "Recently Played",
  },
  vi: {
    exploreQuizzes: "Khám Phá Quiz",
    searchPlaceholder: "Tìm quiz, danh mục, người tạo...",
    heroTitle: "Hành Trình Quiz Bắt Đầu Tại Đây:",
    heroSubtitle:
      "Tạo quiz hấp dẫn, thách đấu bạn bè và nhận thưởng bằng kiến thức của bạn.",
    createQuiz: "Tạo Quiz",
    joinContest: "Tham Gia",
    recentlyPlayed: "Đã Chơi Gần Đây",
  },
};

export function useAppLanguage() {
  const [settings, setSettings] = useLocalStorage<StoredLocaleSettings>(
    "user_settings",
    DEFAULT_LOCALE_SETTINGS,
  );
  const lang = settings.locale?.language ?? "en";

  const language = useMemo(() => (lang in translations ? lang : "en"), [lang]);

  const t = useCallback(
    (key: string, fallback: string) => {
      return translations[language]?.[key] ?? fallback;
    },
    [language],
  );

  const setLanguage = useCallback(
    (newLang: string) => {
      setSettings((prev) => ({
        ...prev,
        locale: {
          ...prev.locale,
          language: newLang,
        },
      }));
    },
    [setSettings],
  );

  return { language, t, setLanguage };
}
