import React from "react";
import {
  DraggableCardBody,
  DraggableCardContainer,
} from "@/components/ui/draggable-card";
import res1 from '../../resume-1-prewiew-web-712x984.webp';
import res2 from '../../res2.webp';
import res3 from '../../res3.webp';
import res4 from '../../res4.webp';

export default function DraggableCardDemo() {
  const images = [res1, res2, res3, res4];
  const items = Array.from({ length: 7 }).map((_, i) => ({
    image: images[i % images.length],
    className: [
      "absolute",
      ["top-10 right-[20%] rotate-[-5deg]", "top-40 right-[25%] rotate-[-7deg]", "top-5 right-[40%] rotate-[8deg]", "top-32 right-[55%] rotate-[10deg]", "top-20 right-[35%] rotate-[2deg]", "top-24 right-[45%] rotate-[-7deg]", "top-8 right-[30%] rotate-[4deg]"][i % 7]
    ].join(" ")
  }));
  return (
    <DraggableCardContainer className="relative flex min-h-screen w-full items-center justify-center overflow-clip ml-8">
      <p className="absolute top-1/2 mx-auto max-w-sm -translate-y-3/4 text-center text-2xl font-black text-neutral-400 md:text-4xl dark:text-neutral-800">
      Let AI do the heavy lifting in your job hunt
      </p>
      {items.map((item, index) => (
        <DraggableCardBody key={index} className={item.className + " p-0 bg-transparent border-none shadow-none"}>
          <img
            src={item.image}
            alt={"Resume Preview " + (index + 1)}
            className="pointer-events-none relative z-10 h-48 w-48 object-cover rounded-md m-0 p-0 border-none shadow-none"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </DraggableCardBody>
      ))}
    </DraggableCardContainer>
  );
} 