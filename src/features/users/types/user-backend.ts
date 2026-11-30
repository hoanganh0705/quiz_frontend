import type {
  UpdateMeDto,
  UpdateMeSettingsDto,
  UserMeResponseDto,
} from "@/lib/api/generated/schemas";

export type { UpdateMeDto, UpdateMeSettingsDto, UserMeResponseDto };

export type CurrentUserResponse = UserMeResponseDto;

export interface Player {
  id: string;
  rank: number;
  name: string;
  avatarUrl?: string | null;
  streak?: number;
  score?: number;
  level?: number;
  levelString?: string;
  badge?: string;
  earned?: number;
  followers?: string | number;
  following?: string | number;
}

export interface UserSettings {
  account: {
    email: string;
    displayName: string;
    username: string;
    avatarUrl: string;
  };
  notifications: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    quizReminders: boolean;
    friendRequests: boolean;
    challengeInvites: boolean;
    weeklyDigest: boolean;
    marketingEmails: boolean;
    achievementAlerts: boolean;
  };
  notificationChannels: {
    inApp: boolean;
    email: boolean;
    push: boolean;
    marketing: boolean;
  };
  privacy: {
    profileVisibility: string;
    showOnlineStatus: boolean;
    showQuizHistory: boolean;
    showAchievements: boolean;
    allowFriendRequests: boolean;
    showInLeaderboard: boolean;
    shareActivityWithFriends: boolean;
  };
  locale: {
    language: string;
    timezone: string;
    dateFormat: string;
    timeFormat: string;
  };
  connectedAccounts: {
    google: ConnectedAccount | null;
    github: ConnectedAccount | null;
    discord: ConnectedAccount | null;
    twitter: ConnectedAccount | null;
  };
}

export interface ConnectedAccount {
  id: string;
  email: string;
  name: string;
  connectedAt: string;
}

export type UserSettingsTabId =
  | "account"
  | "notifications"
  | "privacy"
  | "language"
  | "connected"
  | "connections"
  | "danger";
