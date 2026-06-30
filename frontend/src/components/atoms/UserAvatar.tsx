import { useEffect, useState } from "react";
import { resolveAssetUrl } from "@/lib/api-client";
import { getUserInitials } from "@/lib/user-initials";
import { cn } from "@/lib/utils";

type UserAvatarProps = {
  name: string;
  image?: string | null;
  className?: string;
  fallbackClassName?: string;
  alt?: string;
};

export function UserAvatar({ name, image, className, fallbackClassName, alt = "" }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const src = image ? resolveAssetUrl(image) : null;
  const initials = getUserInitials(name);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        alt={alt}
        className={className}
        onError={() => setFailed(true)}
        src={src}
      />
    );
  }

  return (
    <span aria-hidden className={cn("grid place-items-center", fallbackClassName)}>
      {initials}
    </span>
  );
}
