import { Suspense } from "react";

import { MessagesPage } from "@/features/chat/pages/MessagesPage";

import { buildMetadata } from "@/shared/lib/seo";

import MessagesLoading from "./loading";

export const metadata = buildMetadata({
  title: "Messages | QuizHub",
  description: "Chat 1-on-1 with your friends on QuizHub.",
  path: "/messages",
  noIndex: true,
});

export default function MessagesRoute() {
  return (
    <Suspense fallback={<MessagesLoading />}>
      <MessagesPage />
    </Suspense>
  );
}
