import React from "react";
import { Timeline } from "@/components/ui/timeline";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Search, CheckCircle, Brain, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut"
    }
  },
  hover: {
    y: -5,
    transition: {
      duration: 0.2,
      ease: "easeInOut"
    }
  }
};

const iconVariants = {
  hidden: { scale: 0.8, opacity: 0 },
  visible: { 
    scale: 1, 
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: "easeOut"
    }
  },
  hover: {
    scale: 1.1,
    rotate: 5,
    transition: {
      duration: 0.2,
      ease: "easeInOut"
    }
  }
};

export default function TimelineDemo() {
  const navigate = useNavigate();
  
  const data = [
    {
      title: "Upload Resume",
      content: (
        <div>
          <p className="text-base text-gray-600 dark:text-gray-300">
            Kickstart your job search with the power of AI. Upload your resume and let our system instantly begin decoding your potential.
          </p>
          <motion.div 
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            whileHover="hover"
            viewport={{ once: true }}
            className="backdrop-blur-sm bg-white/80 dark:bg-neutral-900/80 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden"
          >
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-4 mb-6">
                <motion.div 
                  variants={iconVariants}
                  className="h-12 w-12 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 flex items-center justify-center shadow-lg"
                >
                  <Upload className="h-6 w-6 text-white" />
                </motion.div>
                <h4 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">Upload Your Resume</h4>
              </div>
              <p className="text-base text-gray-600 dark:text-gray-300 mb-6">
                Drop your resume and let our AI scan every line. Instant analysis, total security, and a smarter job hunt in seconds.
              </p>
              <Button 
                onClick={() => navigate('/analyze')}
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
              >
                Upload Resume
              </Button>
            </div>
          </motion.div>
        </div>
      ),
    },
    {
      title: "AI Analysis",
      content: (
        <div>
          <p className="mb-6 text-base text-gray-600 dark:text-gray-300">
            Experience AI that reads your resume like a recruiter, but faster and smarter. Our system extracts insights, strengths, and career signals with precision.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                icon: Brain,
                title: "Skills Extraction",
                description: "AI pinpoints your hard and soft skills in seconds — no fluff, just facts.",
                gradient: "from-violet-600 to-purple-500"
              },
              {
                icon: Search,
                title: "Experience Analysis",
                description: "Machine learning breaks down your career journey to highlight impact and growth.",
                gradient: "from-blue-600 to-cyan-500"
              },
              {
                icon: CheckCircle,
                title: "Qualifications Match",
                description: "Seamlessly match your qualifications with industry job standards using smart filters.",
                gradient: "from-emerald-600 to-green-500"
              },
              {
                icon: Sparkles,
                title: "Market Analysis",
                description: "See how your profile stacks up in the real-world job market — updated in real-time.",
                gradient: "from-amber-600 to-orange-500"
              }
            ].map((item, index) => (
              <motion.div
                key={index}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                whileHover="hover"
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: index * 0.1 }}
                className="backdrop-blur-sm bg-white/80 dark:bg-neutral-900/80 rounded-xl border border-gray-200/50 dark:border-gray-800/50 shadow-lg hover:shadow-xl transition-all duration-300 p-6"
              >
                <motion.div 
                  variants={iconVariants}
                  className={`h-12 w-12 rounded-xl bg-gradient-to-r ${item.gradient} flex items-center justify-center shadow-lg mb-4`}
                >
                  <item.icon className="h-6 w-6 text-white" />
                </motion.div>
                <h4 className={`text-lg font-bold mb-2 bg-gradient-to-r ${item.gradient} bg-clip-text text-transparent`}>
                  {item.title}
                </h4>
                <p className="text-base text-gray-600 dark:text-gray-300">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "Get Matched",
      content: (
        <div>
          <p className="mb-6 text-base text-gray-600 dark:text-gray-300">
            Your resume is ready. Now let AI deliver precision-matched opportunities, just for you — no endless scrolling, just smart suggestions.
          </p>
          <motion.div 
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            whileHover="hover"
            viewport={{ once: true }}
            className="backdrop-blur-sm bg-white/80 dark:bg-neutral-900/80 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden"
          >
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-4 mb-6">
                <motion.div 
                  variants={iconVariants}
                  className="h-12 w-12 rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 flex items-center justify-center shadow-lg"
                >
                  <CheckCircle className="h-6 w-6 text-white" />
                </motion.div>
                <h4 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">Your Perfect Matches</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {[
                  "Hyper-personalized job recommendations",
                  "AI-driven skill gap reports",
                  "Pro tips to optimize your resume",
                  "Live insights from current job trends"
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="flex items-center gap-3"
                  >
                    <motion.div
                      whileHover={{ scale: 1.2, rotate: 360 }}
                      transition={{ duration: 0.3 }}
                    >
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    </motion.div>
                    <span className="text-gray-700 dark:text-gray-200">{item}</span>
                  </motion.div>
                ))}
              </div>
              <Button 
                onClick={() => navigate('/jobs')}
                className="w-full bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-700 hover:to-green-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
              >
                View Your Matches
              </Button>
            </div>
          </motion.div>
        </div>
      ),
    },
  ];

  return (
    <div className="relative w-full overflow-clip">
      <Timeline data={data} />
    </div>
  );
}
