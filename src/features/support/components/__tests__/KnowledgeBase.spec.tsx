import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSupportArticles } from "@/features/support/services/support.service";

import { KnowledgeBase } from "../KnowledgeBase";

vi.mock("@/features/support/services/support.service", () => ({
  getSupportArticles: vi.fn(),
}));

const mockFetch = getSupportArticles as unknown as ReturnType<typeof vi.fn>;

function renderWithQueryClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const SAMPLE_ARTICLES = [
  {
    id: "a1",
    title: "How to reset your password",
    slug: "reset-password",
    category: "Account",
    excerpt: "Step-by-step guide.",
    content: "",
    icon: "user",
    readTime: "3 min",
  },
  {
    id: "a2",
    title: "Getting started with quizzes",
    slug: "getting-started",
    category: "Quizzes",
    excerpt: "Build your first quiz in 5 minutes.",
    content: "",
    icon: "book-open",
    readTime: "5 min",
  },
];

describe("KnowledgeBase", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    mockFetch.mockReset();
  });

  it("renders the article grid on success", async () => {
    mockFetch.mockResolvedValue(SAMPLE_ARTICLES);
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(
        screen.getByText("How to reset your password"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("Getting started with quizzes"),
    ).toBeInTheDocument();
  });

  it("filters articles by search query", async () => {
    mockFetch.mockResolvedValue(SAMPLE_ARTICLES);
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(
        screen.getByText("How to reset your password"),
      ).toBeInTheDocument();
    });
    const search = screen.getByLabelText("Search articles");
    fireEvent.change(search, { target: { value: "password" } });
    expect(screen.getByText("How to reset your password")).toBeInTheDocument();
    expect(
      screen.queryByText("Getting started with quizzes"),
    ).not.toBeInTheDocument();
  });

  it("does NOT render a fallback list of static articles on error (regression guard for F-6)", async () => {
    mockFetch.mockRejectedValue(new Error("Network unreachable"));
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(screen.getByTestId("kb-error")).toBeInTheDocument();
    });
    expect(
      screen.queryByText("How to reset your password"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Getting started with quizzes"),
    ).not.toBeInTheDocument();
  });

  it("renders a retry button on error that re-issues the fetch", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network unreachable"));
    mockFetch.mockResolvedValueOnce(SAMPLE_ARTICLES);
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(screen.getByTestId("kb-error")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("kb-retry"));
    await waitFor(() => {
      expect(
        screen.getByText("How to reset your password"),
      ).toBeInTheDocument();
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("renders an empty-state when the API returns zero articles", async () => {
    mockFetch.mockResolvedValue([]);
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(
        screen.getByText("No articles found matching your search."),
      ).toBeInTheDocument();
    });
  });

  it("opens article reader dialog when an article is clicked or activated", async () => {
    mockFetch.mockResolvedValue([
      {
        ...SAMPLE_ARTICLES[0],
        content: "Detailed password reset guide instructions.",
      },
    ]);
    renderWithQueryClient(<KnowledgeBase />);
    await waitFor(() => {
      expect(
        screen.getByText("How to reset your password"),
      ).toBeInTheDocument();
    });

    const card = screen.getByRole("button", {
      name: /how to reset your password/i,
    });
    fireEvent.click(card);

    await waitFor(() => {
      expect(
        screen.getByText("Detailed password reset guide instructions."),
      ).toBeInTheDocument();
    });
  });
});
