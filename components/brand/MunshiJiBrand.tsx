import Link from "next/link";

interface MunshiJiLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  href?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-11 w-11",
  md: "h-14 w-14",
  lg: "h-24 w-24 sm:h-28 sm:w-28",
};

/**
 * Renders the approved Munshi Ji logo asset untouched (no cropping,
 * distortion, or redrawing) alongside the exact brand name and tagline.
 */
export function MunshiJiBrand({
  size = "md",
  showWordmark = true,
  showTagline = false,
  href,
}: MunshiJiLogoProps) {
  const content = (
    <div className="inline-flex items-center gap-3 sm:gap-4">
      <img
        src="/images/munshi-ji-logo.jpg"
        alt="Munshi Ji official logo"
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-contain bg-[#FAF6EE]`}
      />
      {(showWordmark || showTagline) && (
        <div className="flex flex-col">
          {showWordmark && (
            <span
              className={`font-bold tracking-tight text-[#0F2C59] ${
                size === "lg"
                  ? "text-2xl sm:text-3xl"
                  : size === "md"
                    ? "text-xl"
                    : "text-lg"
              }`}
            >
              Munshi Ji
            </span>
          )}
          {showTagline && <MunshiJiTagline size={size} />}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Exact approved tagline:
 * "मुहिम आपकी credit life आसान बनाने के लिए।"
 * Rule: "credit life" in green (#1E7A46), all surrounding Hindi text in black ink (#111111).
 */
export function MunshiJiTagline({
  size = "md",
}: {
  size?: "sm" | "md" | "lg";
}) {
  const textSize =
    size === "lg"
      ? "text-base sm:text-lg"
      : size === "md"
        ? "text-sm sm:text-base"
        : "text-xs sm:text-sm";

  return (
    <p className={`${textSize} font-medium leading-snug text-[#111111]`}>
      मुहिम आपकी{" "}
      <span className="font-semibold text-[#1E7A46]">credit life</span> आसान
      बनाने के लिए।
    </p>
  );
}
