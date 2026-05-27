import { cn } from "@/lib/utils";
import { LOGO_VIEWBOX, logoChildrenMarkup } from "@/lib/logo";
import { siteConfig } from "@/lib/site-config";

type LogoProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  title?: string;
};

export function Logo({
  size = 24,
  strokeWidth = 5,
  className,
  title,
}: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={LOGO_VIEWBOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: logoChildrenMarkup() }}
    />
  );
}

type BrandMarkProps = {
  className?: string;
  size?: number;
  /** Show wordmark next to icon. */
  showWordmark?: boolean;
  /** Use the serif treatment for the wordmark. */
  serif?: boolean;
};

export function BrandMark({
  className,
  size = 22,
  showWordmark = true,
  serif = false,
}: BrandMarkProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 leading-none",
        className,
      )}
    >
      <Logo size={size} strokeWidth={5} title={siteConfig.name} />
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight whitespace-nowrap",
            serif && "font-serif font-medium",
          )}
        >
          {siteConfig.name}
        </span>
      )}
    </span>
  );
}
