"use client";
import { useState, useEffect, useRef, type ImgHTMLAttributes } from "react";
export function ProductImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (image.current?.complete && !image.current.naturalWidth) setFailed(true);
  }, [props.src]);
  if (failed)
    return (
      <span
        className="photo-unavailable"
        role="img"
        aria-label={`${props.alt || "Product"} — photo unavailable`}
      >
        Photo unavailable
      </span>
    );
  return <img {...props} ref={image} onError={() => setFailed(true)} />;
}
