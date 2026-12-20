import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Code2, Cpu, Languages } from 'lucide-react';
import { Logo } from './Logo.jsx';

const SUGGESTED_PROMPTS = [
  {
    icon: Code2,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    title: 'Debug & Refactor Code',
    description: 'Find subtle race conditions or optimize JavaScript, Python, Java & C',
    prompt: 'Write a clean Python function to validate balanced brackets with O(n) complexity and unit test examples.'
  },
  {
    icon: BookOpen,
    accent: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    title: 'Step-by-Step Study & Math',
    description: 'Clear conceptual breakdowns, proofs, and exam-ready notes',
    prompt: 'Explain dynamic programming vs greedy algorithms with a concrete real-world example step by step.'
  },
  {
    icon: Languages,
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    title: 'Hinglish & Content Writing',
    description: 'Draft polished emails, blogs, translations, or natural Hinglish chats',
    prompt: 'Mujhe ek crisp Hinglish LinkedIn post likh ke do launching an AI developer productivity tool.'
  },
  {
    icon: Cpu,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    title: 'System & UI Architecture',
    description: 'Design scalable REST APIs, database schemas, and modern UI flows',
    prompt: 'Design a resilient JWT + refresh token authentication flow in Node.js, Express, and MongoDB.'
  }
];

export function WelcomeScreen({ onPickPrompt }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-3xl mx-auto w-full">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center space-y-4 mb-9"
      >
        <div className="flex justify-center">
          <Logo size="lg" showText={false} />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 dark:text-emerald-300 text-xs font-semibold tracking-wide">
            SNOWFIES AI
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-zinc-900 dark:text-white">
            Your Ideas.{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              Your Intelligence.
            </span>
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            Ask anything. Create everything.
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
        {SUGGESTED_PROMPTS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06 * idx }}
              whileHover={{ y: -2 }}
              onClick={() => onPickPrompt?.(item.prompt)}
              className="text-left p-4 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white/80 dark:bg-[#131620]/80 hover:border-emerald-500/40 dark:hover:border-emerald-500/35 hover:shadow-lg hover:shadow-emerald-500/5 backdrop-blur-xl transition group cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-xl border shrink-0 ${item.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 dark:group-hover:text-emerald-300 transition">
                    {item.title}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
