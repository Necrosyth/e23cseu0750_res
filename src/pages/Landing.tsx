import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import gsap from 'gsap';
import { useNavigate } from 'react-router-dom';
import TimelineDemo from '@/components/ui/timeline-demo';
import DraggableCardDemo from '@/components/ui/draggable-card-demo';
import { PointerHighlight } from "@/components/ui/pointer-highlight";
import AnimatedTooltipPreview from '@/components/ui/animated-tooltip-demo';
import WobbleCardDemo from '@/components/ui/wobble-card-demo';

export default function Landing() {
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    gsap.from(leftRef.current, { opacity: 0, x: -40, duration: 1, ease: 'power3.out' });
    gsap.from(rightRef.current, { opacity: 0, x: 40, duration: 1, ease: 'power3.out', delay: 0.2 });
  }, []);

  return (
    <>
      <section className="relative min-h-[90vh] flex flex-col md:flex-row items-center justify-center overflow-hidden px-4 md:px-0 pb-0">
        {/* Gradient Balls Background */}
        <div className="pointer-events-none absolute top-1/2 left-[60%] w-[350px] h-[350px] rounded-full opacity-25 blur-2xl z-0"
          style={{background: 'radial-gradient(circle at 70% 40%, #A78BFA 0%, #A78BFA00 70%)'}} />
        <div className="pointer-events-none absolute bottom-0 right-0 w-[300px] h-[300px] rounded-full opacity-20 blur-2xl z-0"
          style={{background: 'radial-gradient(circle at 60% 60%, #06b6d4 0%, #06b6d400 70%)'}} />
        {/* Left Side */}
        <div ref={leftRef} className="w-full md:w-1/2 flex flex-col justify-center items-start md:pl-20 z-10 pt-4 md:pt-0 -mt-4 md:-mt-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-6 text-gray-900">
            Instantly Match Your Resume with{" "}
            <PointerHighlight
              rectangleClassName="bg-blue-900/10 border-blue-800/20 shadow-lg"
              pointerClassName="text-blue-800"
            >
              <span className="relative z-10 bg-gradient-to-r from-blue-600 via-purple-500 to-blue-400 bg-clip-text text-transparent">
                Jobs That Matter
              </span>
            </PointerHighlight>
          </h1>
          <p className="text-xl text-gray-600 mb-8 font-poppins font-medium">
            Upload your resume once, get matched with job listings across platforms using AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mb-6 w-full">
            <a href="/analyze" className="relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold tracking-tighter rounded-md group flex-1">
              <span className="absolute inset-0 w-full h-full mt-1 ml-1 transition-all duration-300 ease-in-out bg-gradient-to-r from-blue-600 to-cyan-400 rounded-md group-hover:mt-0 group-hover:ml-0"></span>
              <span className="absolute inset-0 w-full h-full bg-white rounded-md"></span>
              <span className="absolute inset-0 w-full h-full transition-all duration-200 ease-in-out delay-100 bg-gradient-to-r from-blue-600 to-cyan-400 rounded-md opacity-0 group-hover:opacity-100"></span>
              <span className="relative text-blue-600 transition-colors duration-200 ease-in-out delay-100 group-hover:text-white">Upload Resume & Analyze</span>
            </a>
            <a href="/analyze" className="relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold tracking-tighter rounded-md group flex-1">
              <span className="absolute inset-0 w-full h-full mt-1 ml-1 transition-all duration-300 ease-in-out bg-blue-100 rounded-md group-hover:mt-0 group-hover:ml-0"></span>
              <span className="absolute inset-0 w-full h-full bg-white rounded-md"></span>
              <span className="absolute inset-0 w-full h-full transition-all duration-200 ease-in-out delay-100 bg-blue-100 rounded-md opacity-0 group-hover:opacity-100"></span>
              <span className="relative text-blue-700 transition-colors duration-200 ease-in-out delay-100 group-hover:text-blue-900">Try With Sample Resume</span>
            </a>
          </div>
          <div className="text-xs text-gray-500 font-semibold mb-2">Loved by interviewers at</div>
          <div className="flex flex-wrap gap-6 items-center mb-8">
            <AnimatedTooltipPreview />
          </div>
          <div className="text-l text-gray-800 font-medium mt-2">Find your dream job in a minute <br/> AI scans thousands so you don't have to!</div>
        </div>
        {/* Right Side: Draggable Card Demo */}
        <div ref={rightRef} className="w-full md:w-1/2 flex justify-center items-center relative mt-2 md:mt-2">
          <DraggableCardDemo />
        </div>
      </section>

      {/* WobbleCardDemo Section */}
      <div className="mt-0 border-none bg-white">
        <WobbleCardDemo />
      </div>

      {/* Timeline Demo Section */}
      <div className="mt-0 border-none bg-transparent">
        <TimelineDemo />
      </div>

    </>
  );
} 