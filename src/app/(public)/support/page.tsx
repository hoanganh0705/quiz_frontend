import { SupportCenter } from "@/features/support";

import { buildMetadata } from "@/shared/lib/seo";

export const metadata = buildMetadata({
  title: "Support Center | QuizHub",
  description: "Find help articles and support resources for QuizHub.",
  path: "/support",
});

export default function SupportPage() {
  return <SupportCenter />;
}
