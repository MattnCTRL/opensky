import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** The single-author identity mark, consistent across every post surface. */
export function OwnerAvatar({
  className,
  logoSize = 18,
}: {
  className?: string;
  logoSize?: number;
}) {
  return (
    <Avatar className={cn("bg-muted", className)}>
      <AvatarFallback className="bg-transparent">
        <Logo size={logoSize} strokeWidth={5} className="text-foreground" />
      </AvatarFallback>
    </Avatar>
  );
}
