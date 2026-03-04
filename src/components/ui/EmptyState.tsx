import { SearchX } from "lucide-react";

export function EmptyState({
  icon: Icon = SearchX,
  title = "Nothing here yet",
  description,
  action,
}: {
  icon?: React.ElementType;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="p-4 rounded-full bg-gold/10 border border-gold/20 mb-4">
        <Icon className="h-8 w-8 text-gold" />
      </div>
      <h3 className="font-semibold text-white text-lg mb-2">{title}</h3>
      {description && <p className="text-muted-foreground text-sm max-w-xs mb-6">{description}</p>}
      {action}
    </div>
  );
}
