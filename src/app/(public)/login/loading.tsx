import { AuthFormPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function LoginLoading() {
  return (
    <AuthFormPageSkeleton
      ariaLabel="Loading login"
      testId="login-skeleton"
      fields={2}
      showSocialDivider
    />
  );
}
