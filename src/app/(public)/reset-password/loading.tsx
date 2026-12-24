import { AuthFormPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function ResetPasswordLoading() {
  return (
    <AuthFormPageSkeleton
      ariaLabel="Loading reset password"
      testId="reset-password-skeleton"
      fields={3}
    />
  );
}
