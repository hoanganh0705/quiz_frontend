import { AuthFormPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function VerifyEmailLoading() {
  return (
    <AuthFormPageSkeleton
      ariaLabel="Loading email verification"
      testId="verify-email-skeleton"
      fields={1}
    />
  );
}
