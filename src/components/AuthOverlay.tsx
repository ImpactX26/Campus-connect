import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, X } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { HERO_CAMPUS_IMAGE } from '../data/demoCampus';
import { UserRole } from '../types/campus';
import { resolveStudentUsn } from '../lib/academicLibrary';
import { BrandEmblem3D } from './spatial/SpatialPrimitives';

export function AuthOverlay() {
  const { authModalOpen, setAuthModalOpen, switchRole, session, academicLibrary } = useCampus();
  const [role, setRole] = useState<UserRole>(session.role);
  const [usn, setUsn] = useState(session.usn || '1DT22IS042');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const usnMatch = role === 'student' ? resolveStudentUsn(usn, academicLibrary) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'student' && usnMatch) {
      switchRole('student', {
        userId: usnMatch.usn,
        usn: usnMatch.usn,
        email: email || `${usnMatch.usn.toLowerCase()}@dsatm.edu.in`,
        department: usnMatch.departmentName,
        departmentId: usnMatch.departmentId,
        programmeId: usnMatch.programmeId,
        semesterId: usnMatch.semesterId,
      });
      return;
    }
    switchRole(role, { email: email || undefined });
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setAuthModalOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Sign in or switch campus role"
            initial={{ opacity: 0, scale: 0.42, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.56, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20, mass: 0.7 }}
            className="relative w-full max-w-4xl grid md:grid-cols-2 rounded-[32px] overflow-hidden spatial-hero-slab bubble-feature-shell text-white"
          >
            {/* Visual Left Split */}
            <div className="relative hidden md:flex flex-col justify-between p-8 bg-[#080C15] overflow-hidden">
              <img
                src={HERO_CAMPUS_IMAGE}
                alt="DSATM Kanakapura Road campus at twilight"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C15] via-[#080C15]/45 to-[#080C15]/30" />
              <div className="relative z-10 flex items-center gap-2.5">
                <BrandEmblem3D size={34} />
                <span className="font-display font-bold text-[16px] tracking-tight">DSATM CampusConnect</span>
              </div>
              <div className="relative z-10 space-y-2">
                <h2 className="font-display font-semibold text-2xl leading-tight">
                  One Campus. One Connected Experience.
                </h2>
                <p className="text-[13px] text-zinc-200 leading-relaxed">
                  Students sign in with their USN to automatically open their department, programme &amp; semester academic library.
                </p>
              </div>
            </div>

            {/* Form Right Split */}
            <div className="p-7 sm:p-8 flex flex-col justify-between">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="font-display font-semibold text-xl text-white">Sign In / Switch Session</h3>
                  <p className="text-[13px] text-zinc-600 dark:text-zinc-300 mt-1">
                    Preview any DSATM role experience.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  aria-label="Close sign in dialog"
                  className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-2">Role experience</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['student', 'faculty', 'staff', 'admin', 'visitor'] as UserRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`py-2 px-2 rounded-lg text-[12.5px] font-medium capitalize border transition-colors ${
                          role === r
                            ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                            : 'border-white/[0.09] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.07]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {role === 'student' && (
                  <div className="space-y-2">
                    <label htmlFor="auth-usn" className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300">
                      Student USN
                    </label>
                    <input
                      id="auth-usn"
                      type="text"
                      value={usn}
                      onChange={(e) => setUsn(e.target.value.toUpperCase())}
                      placeholder="1DT22IS042"
                      className="w-full h-10 px-3.5 rounded-lg border border-white/[0.1] bg-white/[0.04] text-[13.5px] font-mono uppercase text-white placeholder:text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-zinc-900 dark:border-white"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {['1DT22IS042', '1DT22CS019', '1DT22EC008', '1DT22ME014'].map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => setUsn(sample)}
                          className="px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-[10.5px] font-mono text-zinc-200"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                    {usnMatch ? (
                      <div className="rounded-lg border border-zinc-400 bg-zinc-900 px-3 py-2 text-[11.5px] text-white">
                        Resolved: {usnMatch.departmentName} · {usnMatch.programmeName} · {usnMatch.semesterLabel}
                      </div>
                    ) : usn.trim().length > 0 ? (
                      <div className="text-[11px] text-zinc-100">
                        Format: 1DT&lt;YY&gt;&lt;Branch&gt;&lt;Roll&gt; (e.g., 1DT22IS042)
                      </div>
                    ) : null}
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                    DSATM email (optional for preview)
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@dsatm.edu.in"
                    className="w-full h-10 px-3.5 rounded-lg border border-white/[0.1] bg-white/[0.04] text-[13.5px] text-white placeholder:text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-zinc-900 dark:border-white"
                  />
                </div>

                <div>
                  <label htmlFor="auth-pw" className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-pw"
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Demo session bypasses auth"
                      className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-white/[0.1] bg-white/[0.04] text-[13.5px] text-white placeholder:text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-zinc-900 dark:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-600 dark:text-zinc-300 hover:text-white"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium transition-colors"
                >
                  Continue as {role.charAt(0).toUpperCase() + role.slice(1)}
                </motion.button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
