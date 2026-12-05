import Image from "next/image";
import { cn } from "@/lib/utils";

interface LyceumLogoProps {
  size?: number;
  className?: string;
  invertForDark?: boolean;
}

export function LyceumLogo({
  size = 34,
  className,
  invertForDark = true,
}: LyceumLogoProps) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      <Image
        src="/logo.svg"
        alt="Project Lyceum"
        width={size}
        height={size}
        priority
        unoptimized
        className={cn(
          "size-full scale-[1.3] object-contain",
          invertForDark && "invert brightness-105 contrast-110"
        )}
      />
    </span>
  );
}