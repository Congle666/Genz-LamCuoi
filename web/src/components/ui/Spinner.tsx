import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-accent-600", className)} />;
}

export function FullPageSpinner() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
