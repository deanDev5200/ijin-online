import Image from "next/image";

export function NotificationBellIcon({
  className,
}: {
  className?: string;
}) {
  return (
    <Image
      src="/brand/notification-bell.webp"
      alt=""
      width={64}
      height={64}
      className={className}
      unoptimized
    />
  );
}
