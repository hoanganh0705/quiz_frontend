import { AuthFormPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function ForgotPasswordLoading() {
  return (
    <AuthFormPageSkeleton
      ariaLabel="Loading forgot password"
      testId="forgot-password-skeleton"
      fields={1}
    />
  );
}
