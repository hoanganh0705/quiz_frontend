import { MyPaymentsPage } from "@/features/payments";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Orders | QuizHub",
  description:
    "View your QuizHub VIP orders, pending checkouts, and payment receipts.",
};

export default function PaymentsHistoryRoutePage() {
  return <MyPaymentsPage />;
}
