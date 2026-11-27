import { useState } from "react";

interface BodaPhotoFrameProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  arch?: boolean;
  className?: string;
}

export function BodaPhotoFrame({
  src,
  fallbackSrc,
  alt,
  caption,
  aspectClass = "aspect-[4/5]",
  arch = false,
  className = "",
}: BodaPhotoFrameProps) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return null;
  }

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className={`overflow-hidden border border-[#C5A267]/75 bg-[#FAF5EC] p-1.5 shadow-[0_10px_28px_rgba(75,46,43,0.1)] ${
        arch ? "rounded-t-[999px] rounded-b-xl" : "rounded-xl"
      } ${className}`}
    >
      <div
        className={`relative w-full overflow-hidden ${
          arch ? "rounded-t-[999px] rounded-b-lg" : "rounded-lg"
        } ${aspectClass}`}
      >
        <img
          src={currentSrc}
          alt={alt}
          loading="lazy"
          onError={handleError}
          className="h-full w-full object-cover"
        />
      </div>

      {caption && (
        <p className="font-boda-serif py-1.5 text-center text-[10px] font-semibold tracking-[0.18em] text-[#6B5446] uppercase">
          {caption}
        </p>
      )}
    </div>
  );
}
