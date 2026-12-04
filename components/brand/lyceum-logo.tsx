import Image from "next/image";
import { cn } from "@/lib/utils";

interface LyceumLogoProps {
  size?: number;
  className?: string;
  invertForDark?: boolean;
}

export function LyceumLogo({
  size = 26,
  className,
  invertForDark = true,
}: LyceumLogoProps) {
  return (
    <Image
      src="/logo.svg"
      alt="Project Lyceum"
      width={size}
      height={size}
      priority
      unoptimized
      className={cn(
        "shrink-0 select-none object-contain",
        invertForDark && "invert brightness-100",
        className
      )}
    />
  );
}