import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { BadgeCheck, Briefcase, Check, MapPin, MousePointer2, Send, UploadCloud, Wand2 } from 'lucide-react';

const SCENE_MS = 2800;
const captions = [
  { text: 'Job link opened', icon: Briefcase },
  { text: 'Resume optimized for JD', icon: Wand2 },
  { text: 'Resume uploaded', icon: UploadCloud },
  { text: 'Applied', icon: BadgeCheck },
];
const pop = { type: 'spring' as const, stiffness: 320, damping: 18 };

function JobScene() {
  return (
    <div className="w-[210px] rounded-2xl border border-white/10 bg-[#101b31] p-4 shadow-2xl">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/15">
          <Briefcase className="h-5 w-5 text-cyan-300" />
        </div>
        <div>
          <div className="whitespace-nowrap text-[15px] font-semibold text-white">Java Developer</div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><MapPin className="h-3 w-3" />Hyderabad</div>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-2 w-full rounded-full bg-white/10" />
        <div className="h-2 w-4/5 rounded-full bg-white/10" />
        <div className="h-2 w-3/5 rounded-full bg-white/10" />
      </div>
      <div className="relative mt-4">
        <motion.div
          animate={{ scale: [1, 1, 0.93, 1], backgroundColor: ['#22d3ee', '#22d3ee', '#34d399', '#34d399'] }}
          transition={{ duration: 0.5, delay: 1.2, times: [0, 0.3, 0.6, 1] }}
          className="rounded-xl py-2.5 text-center text-sm font-bold text-slate-950"
        >
          Apply
        </motion.div>
        <motion.div
          initial={{ x: 190, y: 70, opacity: 0 }}
          animate={{ x: 112, y: 18, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          className="absolute left-0 top-0"
        >
          <MousePointer2 className="h-6 w-6 fill-white text-slate-900 drop-shadow-lg" />
        </motion.div>
      </div>
    </div>
  );
}

function ResumePaper({ optimize = false }: { optimize?: boolean }) {
  return (
    <div className="relative w-[170px] overflow-hidden rounded-xl bg-white p-4 shadow-2xl">
      <div className="flex items-center gap-2.5">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-300 to-cyan-500" />
        <div className="flex-1 space-y-1.5">
          <div className="h-2.5 w-full rounded-full bg-slate-700" />
          <div className="h-2 w-2/3 rounded-full bg-slate-300" />
        </div>
      </div>
      <div className="mt-4 space-y-2.5">
        {[100, 84, 94, 70, 90, 60].map((width, index) => (
          <div key={width} className="h-2 rounded-full bg-slate-200" style={{ width: `${width}%` }}>
            {index % 2 === 0 && (
              <motion.div
                initial={{ scaleX: optimize ? 0 : 1 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.35, delay: optimize ? 0.65 + index * 0.18 : 0 }}
                className="h-full origin-left rounded-full bg-emerald-400"
              />
            )}
          </div>
        ))}
      </div>
      {optimize && (
        <motion.div
          initial={{ y: -50 }}
          animate={{ y: 220 }}
          transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
          className="absolute inset-x-0 top-0 h-12 border-b-2 border-emerald-400 bg-gradient-to-b from-transparent to-emerald-300/40"
        />
      )}
    </div>
  );
}

function OptimizeScene() {
  return (
    <div className="relative">
      <ResumePaper optimize />
      {['Java', 'SQL', 'Spring'].map((skill, index) => (
        <motion.span
          key={skill}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...pop, delay: 0.9 + index * 0.35 }}
          className={`absolute rounded-full bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950 shadow-lg ${
            ['-right-9 top-5', '-left-8 top-24', '-right-10 bottom-6'][index]
          }`}
        >
          {skill}
        </motion.span>
      ))}
    </div>
  );
}

function UploadScene() {
  return (
    <div className="relative w-[220px] rounded-2xl border-2 border-dashed border-cyan-300/40 bg-[#0d1830] px-5 pb-5 pt-6 text-center shadow-2xl">
      <motion.div animate={{ y: [0, -7, 0] }} transition={{ duration: 0.9, repeat: 2 }}>
        <UploadCloud className="mx-auto h-12 w-12 text-cyan-300" />
      </motion.div>
      <motion.div
        initial={{ y: 150, scale: 0.75, opacity: 1 }}
        animate={{ y: -50, scale: 0.12, opacity: [1, 1, 0] }}
        transition={{ duration: 1, delay: 0.25, ease: 'easeIn' }}
        className="absolute inset-x-0 top-0 z-10 flex justify-center"
      >
        <ResumePaper />
      </motion.div>
      <div className="mt-3 text-sm font-semibold text-white">resume.pdf</div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1, delay: 1.1, ease: 'easeInOut' }}
          className="h-full origin-left rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
        />
      </div>
    </div>
  );
}

function AppliedScene({ still }: { still: boolean }) {
  return (
    <div className="relative grid h-[200px] w-[220px] place-items-center">
      {!still && [0, 1].map((ring) => (
        <motion.div
          key={ring}
          initial={{ scale: 0.5, opacity: 0.7 }}
          animate={{ scale: 1.7, opacity: 0 }}
          transition={{ duration: 1.3, delay: 0.3 + ring * 0.4 }}
          className="absolute h-28 w-28 rounded-full border-2 border-emerald-300"
        />
      ))}
      <motion.div
        initial={still ? false : { scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ ...pop, delay: 0.15 }}
        className="grid h-28 w-28 place-items-center rounded-full bg-emerald-400 shadow-[0_0_60px_rgba(52,211,153,0.55)]"
      >
        <Check className="h-16 w-16 text-slate-950" strokeWidth={3} />
      </motion.div>
      {!still && (
        <motion.div
          initial={{ x: -50, y: 80, opacity: 0, rotate: 10 }}
          animate={{ x: [-50, 20, 200], y: [80, -40, -110], opacity: [0, 1, 0], rotate: 0 }}
          transition={{ duration: 1.7, delay: 0.5, ease: 'easeInOut' }}
          className="absolute"
        >
          <Send className="h-10 w-10 fill-white/20 text-white" />
        </motion.div>
      )}
    </div>
  );
}

/** A short looping story next to the hero picture: open job, tailor resume, upload, applied. */
export function HeroApplyDemo() {
  const still = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [scene, setScene] = useState(0);

  useEffect(() => {
    if (still || !inView) return;
    const timer = setInterval(() => setScene((value) => (value + 1) % captions.length), SCENE_MS);
    return () => clearInterval(timer);
  }, [still, inView]);

  const current = still ? captions.length - 1 : scene;
  const { text, icon: Icon } = captions[current];

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Auto Apply opens the job, optimizes your resume for it, uploads it and applies"
      className="pointer-events-none absolute -left-2 top-[3%] z-20 h-[330px] w-[290px] origin-top-left scale-[0.66] sm:left-0 sm:scale-100"
    >
      <AnimatePresence>
        <motion.div
          key={current}
          initial={still ? false : { opacity: 0, scale: 0.2, x: -20, y: 190 }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: -50 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-0 top-0 grid h-[262px] place-items-center"
        >
          {current === 0 && <JobScene />}
          {current === 1 && <OptimizeScene />}
          {current === 2 && <UploadScene />}
          {current === 3 && <AppliedScene still={still} />}
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3">
        <motion.div
          key={text}
          initial={still ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-emerald-300/40 bg-[#0b2a28] px-4 py-2 text-[18px] font-semibold text-white shadow-xl sm:text-sm"
        >
          <Icon className="h-5 w-5 text-emerald-300 sm:h-4 sm:w-4" />
          {text}
        </motion.div>
        <div className="flex gap-2">
          {captions.map((caption, index) => (
            <span
              key={caption.text}
              className={`h-1.5 rounded-full transition-all duration-500 ${index === current ? 'w-8 bg-emerald-400' : index < current ? 'w-3 bg-emerald-400/60' : 'w-3 bg-white/20'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
