import { AlertTriangle } from "lucide-react";

export function ErrorState({ message = "Something went wrong" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="p-4 rounded-full bg-destructive/10 border border-destructive/20 mb-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="font-semibold text-white text-lg mb-2">Something went wrong</h3>
      <p className="text-muted-foreground text-sm">{message}</p>
    </div>
  );
}
