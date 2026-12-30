import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

const iconSizeMap = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-10 w-10",
};

const textSizeMap = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-xl",
};

export function Logo({
  className,
  showWordmark = true,
  size = "md",
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0", iconSizeMap[size])}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#0B1220" />
        <path
          d="M7.5 23.5V9.5C7.5 8.39543 8.39543 7.5 9.5 7.5H18.5L23.5 12.5V23.5C23.5 24.6046 22.6046 25.5 21.5 25.5H9.5C8.39543 25.5 7.5 24.6046 7.5 23.5Z"
          fill="#FFFFFF"
          fillOpacity="0.08"
          stroke="#3B82F6"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M18 7.5V12.5C18 13.0523 18.4477 13.5 19 13.5H23.5"
          stroke="#3B82F6"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 21C12.2 14.5 17.8 11.2 24.2 15.2"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="24.2" cy="15.2" r="2.75" fill="#F97316" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-[family-name:var(--font-display)] font-semibold tracking-tight text-[var(--text-primary)]",
            textSizeMap[size]
          )}
        >
          Paper<span className="text-[var(--accent)]">Portal</span>
        </span>
      )}
    </span>
  );
}
