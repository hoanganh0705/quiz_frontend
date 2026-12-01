import Link from "next/link";

import { Home, Search } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { GoBackButton } from "@/shared/ui/GoBackButton";
import { cn } from "@/shared/utils/merge-class-names";

export default function NotFound() {
  return (
    <div
      className={cn(
        PAGE_CONTAINER_CLASS,
        "min-h-[calc(100vh-7rem)] bg-background flex items-center justify-center",
      )}
    >
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <h1 className="font-mono tabular-nums text-8xl font-bold text-default mb-2">
            404
          </h1>
          <div className="w-16 h-1 bg-default mx-auto rounded-full" />
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-2">
          Page Not Found
        </h2>
        <p className="text-muted-foreground mb-8">
          Oops! The page you&apos;re looking for doesn&apos;t exist or has been
          moved.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            asChild
            className="bg-default hover:bg-default-hover text-default-foreground"
          >
            <Link href="/">
              <Home className="w-4 h-4 mr-2" aria-hidden="true" />
              Go Home
            </Link>
          </Button>
          <Button asChild variant="outline" className="border-border">
            <Link href="/quizzes">
              <Search className="w-4 h-4 mr-2" aria-hidden="true" />
              Explore Quizzes
            </Link>
          </Button>
        </div>

        <GoBackButton />
      </div>
    </div>
  );
}
