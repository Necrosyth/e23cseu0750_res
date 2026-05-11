"use client";

import React from "react";
import { Box, Lock, Search, Settings, Sparkles } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

export default function WobbleCardDemo() {
  return (
    <ul className="grid grid-cols-1 grid-rows-none gap-4 md:grid-cols-12 md:grid-rows-3 lg:gap-4 xl:max-h-[34rem] xl:grid-rows-2">
      <GridItem
        area="md:[grid-area:1/1/2/7] xl:[grid-area:1/1/2/5]"
        icon={<Box className="h-5 w-5 text-cyan-500" />}
        title="Instantly Match with Top Jobs"
        description="Our AI scans thousands of listings to connect you with roles that fit your unique skills and experience."
      />
      <GridItem
        area="md:[grid-area:1/7/2/13] xl:[grid-area:2/1/3/5]"
        icon={<Settings className="h-5 w-5 text-purple-500" />}
        title="Personalized Resume Insights"
        description="Get actionable feedback and tips to boost your resume's impact and land more interviews."
      />
      <GridItem
        area="md:[grid-area:2/1/3/7] xl:[grid-area:1/5/3/8]"
        icon={<Lock className="h-5 w-5 text-blue-500" />}
        title="Track, Save, and Apply Effortlessly"
        description="Organize your job search, save your favorite listings, and apply directly—all in one dashboard."
      />
      <GridItem
        area="md:[grid-area:2/7/3/13] xl:[grid-area:1/8/2/13]"
        icon={<Sparkles className="h-5 w-5 text-pink-400" />}
        title="AI-Powered Matching"
        description="Our advanced AI analyzes your skills and experience to find the perfect job matches."
      />
      <GridItem
        area="md:[grid-area:3/1/4/13] xl:[grid-area:2/8/3/13]"
        icon={<Search className="h-5 w-5 text-cyan-500" />}
        title="Cross-Platform Job Search"
        description="Find opportunities across LinkedIn, Naukri, Indeed, and more—all in one place."
      />
    </ul>
  );
}

interface GridItemProps {
  area: string;
  icon: React.ReactNode;
  title: string;
  description: React.ReactNode;
}

const GridItem = ({ area, icon, title, description }: GridItemProps) => {
  return (
    <li className={`min-h-[14rem] list-none ${area}`}>
      <div className="relative h-full rounded-2xl bg-white shadow-xl p-2 md:rounded-3xl md:p-3 overflow-hidden border border-blue-100 dark:bg-neutral-900 dark:border-neutral-800">
        <GlowingEffect
          spread={80}
          blur={32}
          glow={true}
          disabled={false}
          proximity={9999}
          inactiveZone={0}
        />
        <div className="relative flex h-full flex-col justify-between gap-6 rounded-xl p-6 md:p-6">
          <div className="flex flex-1 flex-col justify-between gap-3">
            <div className="w-fit rounded-lg border border-blue-100 bg-blue-50 p-2 dark:border-blue-900 dark:bg-blue-950 shadow">
              {icon}
            </div>
            <div className="space-y-3">
              <h3 className="pt-0.5 font-sans text-xl md:text-2xl font-semibold text-balance text-blue-900 dark:text-blue-100">
                {title}
              </h3>
              <h2 className="font-sans text-sm md:text-base text-gray-600 dark:text-blue-200">
                {description}
              </h2>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}; 