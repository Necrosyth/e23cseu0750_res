import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);

const ResumeScore = () => {
  const scoreRef = useRef(null);
  const featuresRef = useRef(null);

  useEffect(() => {
    // Animate score circle
    gsap.fromTo(
      scoreRef.current,
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 1, ease: 'elastic.out(1, 0.5)' }
    );

    // Animate features
    gsap.fromTo(
      featuresRef.current.children,
      { y: 50, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: featuresRef.current,
          start: 'top center+=100',
        },
      }
    );
  }, []);

  const features = [
    {
      title: 'ATS Optimization',
      description: 'Ensure your resume passes through Applicant Tracking Systems with our advanced optimization technology.',
      score: '95%'
    },
    {
      title: 'Keyword Analysis',
      description: 'We analyze job descriptions to identify and incorporate relevant keywords in your resume.',
      score: '92%'
    },
    {
      title: 'Content Quality',
      description: 'Get detailed feedback on your resume content, formatting, and overall presentation.',
      score: '88%'
    },
    {
      title: 'Industry Standards',
      description: 'Your resume is evaluated against industry best practices and current hiring trends.',
      score: '90%'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-cyan-50 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl mb-4">
            Resume Score Analysis
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get a comprehensive analysis of your resume's effectiveness and detailed recommendations for improvement.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Score Circle */}
          <div className="flex justify-center">
            <div
              ref={scoreRef}
              className="relative w-64 h-64 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center shadow-xl"
            >
              <div className="absolute inset-0 rounded-full bg-white opacity-10"></div>
              <div className="text-center">
                <span className="text-6xl font-bold text-white">85</span>
                <span className="text-2xl text-white">/100</span>
                <p className="text-white mt-2">Overall Score</p>
              </div>
            </div>
          </div>

          {/* Features */}
          <div ref={featuresRef} className="space-y-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.2 }}
                className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-gray-900">{feature.title}</h3>
                  <span className="text-2xl font-bold text-blue-600">{feature.score}</span>
                </div>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-20 text-center"
        >
          <button className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors duration-300 shadow-lg hover:shadow-xl">
            Upload Your Resume for Analysis
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default ResumeScore; 