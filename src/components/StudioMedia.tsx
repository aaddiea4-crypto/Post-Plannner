import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

interface StudioMediaProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function StudioMedia({
  src,
  alt,
  className = "",
  fallbackLabel = "Studio Inspiration",
}: StudioMediaProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FCE8F0] text-[#D81B60]/60 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#6B4857] text-center">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
