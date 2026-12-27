import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, ArrowRight, Loader2, Award, QrCode } from 'lucide-react';

export function LoginView({ onLoginSuccess, onOpenVerify }) {
  const [email, setEmail] = useState('admin@ska.edu');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLoginSuccess(email, password);
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left luxury brand column */}
      <div className="lg:w-[46%] bg-navy-900 text-white relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, #c89b3c 0%, transparent 45%), radial-gradient(circle at 82% 85%, #224075 0%, transparent 50%)',
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-lg">
            <img src="/assets/skillauro-icon.png" alt="Skillauro" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="font-bold tracking-wide text-white text-xl leading-none">
              Skill<span className="text-orange-400">auro</span>
            </div>
            <div className="text-[11px] text-sky-200 tracking-widest uppercase mt-1">
              Learn · Innovate · Succeed
            </div>
          </div>
        </div>

        <div className="relative my-12 lg:my-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-gold-400/30 text-gold-300 text-xs font-medium mb-6">
            <ShieldCheck className="w-3.5 h-3.5" /> Protected Issuer Console
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
            Issue, Sync & Verify Certificates in Seconds.
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed max-w-md">
            Directly connected to your Google Sheet format, featuring custom template uploads,
            high-resolution PDF & PNG generation, and scannable QR verification for every student.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4 max-w-md">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <div className="text-gold-400 font-mono text-xs font-semibold">SHEET SYNC</div>
              <div className="text-xs text-slate-300 mt-1">Webhook, OAuth2 & Offline Queue</div>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <div className="text-gold-400 font-mono text-xs font-semibold">QR VERIFIED</div>
              <div className="text-xs text-slate-300 mt-1">Public scan page, no login needed</div>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-white/10">
          <span className="text-xs text-slate-400">
            Student or employer verifying a certificate?
          </span>
          <button
            type="button"
            onClick={onOpenVerify}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Open Public Verification Page
          </button>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/60 p-7 sm:p-9">
            <div className="mb-7">
              <h2 className="text-2xl font-bold text-slate-900">Sign in to Studio</h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Enter your authorized account to manage certificates and templates.
              </p>
            </div>

            {error && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@ska.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition shadow-md disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Signing in…
                  </>
                ) : (
                  <>
                    Sign In <ArrowRight className="w-4 h-4 text-gold-400" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 rounded-xl bg-amber-50/70 border border-amber-200/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-amber-900 leading-relaxed">
                  <span className="font-semibold">Initial Admin:</span>{' '}
                  <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded border border-amber-200">
                    admin@ska.edu
                  </code>{' '}
                  /{' '}
                  <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded border border-amber-200">
                    Admin@123
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@ska.edu');
                    setPassword('Admin@123');
                  }}
                  className="shrink-0 text-[11px] font-semibold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                >
                  Fill
                </button>
              </div>
              <p className="text-[11px] text-amber-700 mt-1">
                Change this password anytime in Settings → Account Security.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
