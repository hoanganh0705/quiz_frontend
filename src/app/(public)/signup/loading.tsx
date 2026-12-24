import { AuthFormPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function SignupLoading() {
  return (
    <AuthFormPageSkeleton
      ariaLabel="Loading sign up"
      testId="signup-skeleton"
      fields={3}
      showSocialDivider
    />
  );
}
