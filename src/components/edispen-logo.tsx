import Image from "next/image";

import { cn } from "@/lib/utils";

type EdispenLogoProps = {
  /**
   * `full` shows the emblem together with the "E-Dispen" wordmark. `mark` shows
   * only the emblem and is used where space is tight, such as the app header.
   */
  variant?: "full" | "mark";
  className?: string;
  priority?: boolean;
};

const LOGO_ASSETS = {
  full: {
    src: "/brand/edispen-logo.png",
    width: 544,
    height: 447,
    alt: "E-Dispen",
  },
  mark: {
    src: "/brand/edispen-mark.png",
    width: 416,
    height: 322,
    alt: "",
  },
} as const;

/** Logo E-Dispen with a transparent background. */
export function EdispenLogo({
  variant = "mark",
  className,
  priority = false,
}: EdispenLogoProps) {
  const asset = LOGO_ASSETS[variant];

  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      className={cn("object-contain", className)}
    />
  );
}
