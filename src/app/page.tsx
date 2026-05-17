"use client";

import Link from "next/link";
import { ArrowRight, Brain, Calendar, Code2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50">
      {/* Background Ornaments */}
      <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-blue-400/20 blur-[120px]" />
      <div className="pointer-events-none absolute right-[-10%] bottom-[-10%] h-[40%] w-[40%] rounded-full bg-indigo-400/20 blur-[120px]" />

      <main className="z-10 mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600"
        >
          <Sparkles size={16} />
          <span>Vibe Coding Era</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-6 max-w-4xl text-5xl leading-tight font-extrabold tracking-tight text-slate-900 md:text-7xl"
        >
          Don't manage tasks.
          <br />
          <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Let AI do the thinking.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-10 max-w-2xl text-lg text-slate-600 md:text-xl"
        >
          Describe your side project. Gemini AI breaks it down. Google Calendar blocks your time.
          GitHub Webhooks auto-complete tasks. Just code.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex w-full flex-col justify-center gap-4 sm:flex-row"
        >
          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-8 py-4 font-semibold text-white shadow-xl shadow-slate-200 transition-transform hover:scale-105 hover:bg-slate-800"
          >
            Go to Dashboard
            <ArrowRight size={20} />
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-8 py-4 font-semibold text-slate-700 shadow-sm transition-transform hover:scale-105 hover:bg-slate-50"
          >
            <Code2 size={20} />
            View Repository
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.6 }}
          className="mt-24 grid grid-cols-1 gap-8 text-left md:grid-cols-3"
        >
          <div className="flex flex-col items-start rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Brain size={24} />
            </div>
            <h3 className="mb-2 text-xl font-bold text-slate-900">Smart Breakdown</h3>
            <p className="text-slate-500">
              Gemini 1.5 analyzes your tech stack and breaks down your project into realistic
              milestones.
            </p>
          </div>
          <div className="flex flex-col items-start rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Calendar size={24} />
            </div>
            <h3 className="mb-2 text-xl font-bold text-slate-900">Auto Time-Blocking</h3>
            <p className="text-slate-500">
              Tasks are automatically pushed to your Google Calendar to ensure you find the time to
              code.
            </p>
          </div>
          <div className="flex flex-col items-start rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Code2 size={24} />
            </div>
            <h3 className="mb-2 text-xl font-bold text-slate-900">Zero Admin Work</h3>
            <p className="text-slate-500">
              Type "Fixes #1" in your git commit, and webhooks will automatically mark tasks as
              done.
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
