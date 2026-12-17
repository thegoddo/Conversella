import Image from "next/image";
import { useState } from "react";

/** Decorative: always place next to, or inside something labelled with, the name. */
export function AvatarPortrait({ id, name }: { id: string; name: string }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <span
        aria-hidden="true"
        className="flex size-full items-center justify-center rounded-full bg-cyan/20 text-4xl"
      >
        {name[0]}
      </span>
    );
  }
  return (
    <Image
      src={`/live2d/${id}/portrait.png`}
      alt=""
      width={448}
      height={448}
      unoptimized
      onError={() => setMissing(true)}
      className="size-full rounded-full object-cover"
    />
  );
}
