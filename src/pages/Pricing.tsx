import { Button } from "@/components/ui/button";
import { Check, Minus } from "lucide-react";

const plans = [
  {
    name: "Basic Package",
    price: "FREE",
    description: "Start building your resume today for free.",
    features: {
      "Resume Tools": [
        { text: "Resume Builder", included: true },
        { text: "Resume Templates", included: true },
        { text: "Cover Letter Builder", included: true },
        { text: "Cover Letters", included: true },
        { text: "Download in TXT Format", included: true },
        { text: "Unlimited Downloads, Prints and edits", included: false },
      ],
      "Job Tools": [
        { text: "Resume Check", included: true },
        { text: "Instant Job Matches", included: true },
      ],
      "Premium Tools": [
        { text: "Bold.Pro", included: true },
      ],
    },
    cta: "Import Existing Resume",
    ctaVariant: "outline",
    badge: null,
    subtext: null,
  },
  {
    name: "Pro Package",
    price: "₹195.00",
    description: "With a 14 day trial for:",
    features: {
      "Resume Tools": [
        { text: "Resume Builder", included: true },
        { text: "Resume Templates", included: true },
        { text: "Cover Letter Builder", included: true },
        { text: "Cover Letter Templates", included: true },
        { text: "Download in Multiple Formats", included: true },
        { text: "Unlimited Downloads, Prints and edits", included: true },
      ],
      "Job Tools": [
        { text: "Resume Check", included: true },
        { text: "Instant Job Matches", included: true },
      ],
      "Premium Tools": [
        { text: "Bold.Pro", included: true },
      ],
    },
    cta: "Build My Resume Now",
    ctaVariant: "default",
    badge: { text: "MOST POPULAR", color: "bg-cyan-600" },
    subtext:
      "After 14 days, auto-renews at ₹395.00 billed every 4 weeks. Cancel anytime.",
  },
  {
    name: "Annual Package",
    price: "₹99.58",
    description: "/month",
    features: {
      "Resume Tools": [
        { text: "Resume Builder", included: true },
        { text: "Resume Templates", included: true },
        { text: "Cover Letter Builder", included: true },
        { text: "Cover Letter Templates", included: true },
        { text: "Download in Multiple Formats", included: true },
        { text: "Unlimited Downloads, Prints and edits", included: true },
      ],
      "Job Tools": [
        { text: "Resume Check", included: true },
        { text: "Instant Job Matches", included: true },
      ],
      "Premium Tools": [
        { text: "Bold.Pro", included: true },
      ],
    },
    cta: "Build My Resume Now",
    ctaVariant: "default",
    badge: { text: "BEST VALUE", color: "bg-emerald-500" },
    subtext:
      "Pay ₹1,195.00 at once, save 77%. Auto-renews each year. Cancel anytime.",
  },
];

const paymentOptions = [
  { name: "VISA", src: "https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png" },
  { name: "Mastercard", src: "https://upload.wikimedia.org/wikipedia/commons/0/04/Mastercard-logo.png" },
  { name: "RuPay", src: "https://upload.wikimedia.org/wikipedia/commons/8/84/RuPay.svg" },
  { name: "American Express", src: "https://upload.wikimedia.org/wikipedia/commons/3/30/American_Express_logo_%282018%29.svg" },
];

export default function Pricing() {
  return (
    <div className="py-16 bg-white min-h-screen flex flex-col justify-between">
      <div className="max-w-5xl mx-auto w-full px-4">
        <div className="text-center mb-10 mt-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-2">Simple pricing with one goal.<br />To get you hired.</h1>
          <div className="mt-4 text-lg text-gray-700 flex flex-col gap-1 items-center">
            <span>↑ <b>30%</b> higher chance of getting a job<sup>1</sup></span>
            <span>↑ <b>40%</b> higher response rate from recruiters<sup>1</sup></span>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <Button className="px-8 py-3 text-lg font-semibold bg-blue-700 hover:bg-blue-800" size="lg">Import Existing Resume</Button>
            <Button className="px-8 py-3 text-lg font-semibold bg-yellow-400 hover:bg-yellow-500 text-gray-900" size="lg">Build My Resume Now</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12 mb-8">
          {plans.map((plan, idx) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-2xl shadow-xl border border-gray-200 flex flex-col items-center px-6 py-10 transition-transform duration-300 ${plan.badge ? 'z-10 scale-105' : 'scale-100'} ${idx === 1 ? 'shadow-2xl' : ''}`}
            >
              {plan.badge && (
                <span className={`absolute -top-5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold text-white ${plan.badge.color} shadow-md tracking-wide`}>{plan.badge.text}</span>
              )}
              <h2 className="text-xl font-bold text-gray-900 mb-2 text-center">{plan.name}</h2>
              <div className="flex items-end justify-center gap-1 mb-2">
                <span className="text-3xl font-extrabold text-gray-900">{plan.price}</span>
                {plan.name === 'Annual Package' && <span className="text-base text-gray-500">/month</span>}
              </div>
              {plan.description && <div className="text-gray-600 text-sm mb-2 text-center">{plan.description}</div>}
              {plan.subtext && <div className="text-xs text-gray-500 mb-4 text-center">{plan.subtext}</div>}
              <div className="w-full mt-4">
                {Object.entries(plan.features).map(([section, features]) => (
                  <div key={section} className="mb-4">
                    <div className="font-semibold text-blue-700 mb-2 text-sm">{section}</div>
                    <ul className="space-y-2">
                      {features.map((feature) => (
                        <li key={feature.text} className="flex items-center gap-2 text-gray-700 text-sm">
                          {feature.included ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Minus className="w-4 h-4 text-gray-300" />
                          )}
                          <span className={feature.included ? '' : 'line-through text-gray-400'}>{feature.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Button
                className={`mt-6 w-full text-base font-semibold ${plan.ctaVariant === 'outline' ? 'bg-white text-blue-700 border border-blue-700 hover:bg-blue-50' : 'bg-blue-700 text-white hover:bg-blue-800'} py-2`}
                variant={plan.ctaVariant === 'outline' ? 'outline' : 'default'}
              >
                {plan.cta}
              </Button>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center mt-8">
          <div className="text-xs text-gray-500 mb-2">Payment options we support:</div>
          <div className="flex gap-4 items-center">
            {paymentOptions.map(opt => (
              <img key={opt.name} src={opt.src} alt={opt.name} className="h-6 w-auto object-contain" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
} 