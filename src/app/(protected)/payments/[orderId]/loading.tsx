import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

export default function PaymentOrderLoading(): React.ReactElement {
  return (
    <div className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
      <div className="h-9 w-64 rounded-md bg-muted animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 h-96 rounded-xl bg-muted animate-pulse" />
        <div className="lg:col-span-7 h-96 rounded-xl bg-muted animate-pulse" />
      </div>
    </div>
  );
}
