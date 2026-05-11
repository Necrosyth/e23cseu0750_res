"use client";
import {
  useMotionValueEvent,
  useScroll,
  useTransform,
  motion,
  AnimatePresence,
} from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

interface TimelineEntry {
  title: string;
  content: React.ReactNode;
}

export const Timeline = ({ data }: { data: TimelineEntry[] }) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setHeight(rect.height);
    }
  }, [ref]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 10%", "end 50%"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.1], [0, 1]);

  // Update active index based on scroll position
  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      const newIndex = Math.floor(latest * data.length);
      if (newIndex !== activeIndex && newIndex >= 0 && newIndex < data.length) {
        setActiveIndex(newIndex);
      }
    });
    return () => unsubscribe();
  }, [scrollYProgress, data.length, activeIndex]);

  return (
    <div
      className="w-full bg-gradient-to-b from-white via-gray-50/50 to-white dark:from-[#0B0B0F] dark:via-neutral-950/50 dark:to-[#0B0B0F] font-sans"
      ref={containerRef}
    >
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-7xl mx-auto py-12 px-4 md:px-8 lg:px-10"
      >
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold mb-4 text-gray-900 dark:text-white max-w-4xl">
          Your Journey to the Perfect Job
        </h2>
        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl">
          Follow these simple steps to analyze your resume and get matched with opportunities that align with your career goals.
        </p>
      </motion.div>

      <div ref={ref} className="relative max-w-7xl mx-auto pb-12 px-4 md:px-8 lg:px-10">
        {data.map((item, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            viewport={{ once: true, margin: "-100px" }}
            className="flex justify-start pt-8 md:pt-20 md:gap-8"
          >
            <div className="sticky flex flex-col md:flex-row z-40 items-center top-32 self-start max-w-xs lg:max-w-sm md:w-full">
              <motion.div 
                animate={{ 
                  scale: activeIndex === index ? 1.1 : 1,
                  backgroundColor: activeIndex === index 
                    ? "rgb(37, 99, 235)" 
                    : "rgb(226, 232, 240)"
                }}
                transition={{ duration: 0.3 }}
                className="h-10 w-10 absolute left-3 md:left-3 rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg ring-4 ring-white dark:ring-neutral-900"
              >
                <motion.div 
                  animate={{ 
                    scale: activeIndex === index ? 1.2 : 1,
                    rotate: activeIndex === index ? 360 : 0
                  }}
                  transition={{ duration: 0.5 }}
                  className="h-6 w-6 rounded-full bg-white dark:bg-black flex items-center justify-center"
                >
                  <span className="text-blue-600 dark:text-blue-400 font-bold">{index + 1}</span>
                </motion.div>
              </motion.div>
              <motion.h3 
                animate={{ 
                  opacity: activeIndex === index ? 1 : 0.7,
                  x: activeIndex === index ? 0 : -10
                }}
                className="hidden md:block text-2xl md:pl-16 md:text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-400 bg-clip-text text-transparent"
              >
                {item.title}
              </motion.h3>
            </div>

            <motion.div 
              animate={{ 
                opacity: activeIndex === index ? 1 : 0.7,
                x: activeIndex === index ? 0 : 20
              }}
              transition={{ duration: 0.3 }}
              className="relative pl-16 pr-4 md:pl-4 w-full"
            >
              <h3 className="md:hidden block text-2xl mb-4 text-left font-bold bg-gradient-to-r from-blue-600 to-cyan-400 bg-clip-text text-transparent">
                {item.title}
              </h3>
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {item.content}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        ))}
        <motion.div
          style={{
            height: height + "px",
          }}
          className="absolute md:left-8 left-8 top-0 overflow-hidden w-[2px] bg-gradient-to-b from-blue-600/20 via-cyan-400/20 to-transparent"
        >
          <motion.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="absolute inset-x-0 top-0 w-[2px] bg-gradient-to-t from-blue-600 via-cyan-400 to-transparent rounded-full"
          />
        </motion.div>
      </div>
    </div>
  );
}; 