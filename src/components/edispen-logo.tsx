import Image from "next/image";

import { cn } from "@/lib/utils";

type EdispenLogoProps = {
  /**
   * `full` shows the emblem together with the "SIMPATI" wordmark. `mark` shows
   * only the emblem and is used where space is tight, such as the app header.
   */
  variant?: "full" | "mark";
  className?: string;
  priority?: boolean;
};

const LOGO_ASSETS = {
  full: {
    src: "/brand/edispen-logo.png",
    width: 768,
    height: 768,
    alt: "SIMPATI",
  },
  mark: {
    src: "/brand/edispen-mark.png",
    width: 640,
    height: 500,
    alt: "",
  },
} as const;

/** SIMPATI logo with a transparent background. */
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
