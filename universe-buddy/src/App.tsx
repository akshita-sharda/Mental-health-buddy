import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { HeartHandshake, Home, Moon, Orbit, Settings, ShieldCheck, Sparkles, Sun, Wind } from 'lucide-react';
import { useBuddy } from './lib/store';
import { useReducedMotion } from './lib/hooks';
import { useDayPart } from './lib/useDayPart';
import Atmosphere from './components/Atmosphere';
import QuickCalm from './components/QuickCalm';
import Landing from './pages/Landing';

const Onboarding = lazy(() => import('./pages/Onboarding'));
const Space = lazy(() => import('./pages/Space'));
const Calm = lazy(() => import('./pages/Calm'));
const Sit = lazy(() => import('./pages/Sit'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Help = lazy(() => import('./pages/Help'));

const titles: Record<string, string> = {
  '/': 'Universe Buddy · your own little universe',
  '/space': 'your space · Universe Buddy',
  '/calm': 'calm corner · Universe Buddy',
  '/sit': 'sitting together · Universe Buddy',
  '/meet': 'meet your buddy · Universe Buddy',
  '/settings': 'settings · Universe Buddy',
  '/privacy': 'privacy · Universe Buddy',
  '/help': 'human support · Universe Buddy',
};

export default function App() {
  const location = useLocation();
  const reduced = useReducedMotion();
  const theme = useBuddy(s => s.theme);
  const lateNight = useBuddy(s => s.lateNight);
  const update = useBuddy(s => s.update);
  const resetKey = useBuddy(s => s.resetKey);
  const part = useDayPart();
  const [waking, setWaking] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.motion = reduced ? 'off' : 'on';
    root.dataset.hour = lateNight ? part : 'day';
  }, [theme, reduced, lateNight, part]);

  useEffect(() => {
    const timer = setTimeout(() => setWaking(false), reduced ? 0 : 850);
    return () => clearTimeout(timer);
  }, [reduced]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.title = titles[location.pathname] ?? 'Universe Buddy';
    const id = setTimeout(() => document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true }), 100);
    return () => clearTimeout(id);
  }, [location.pathname]);

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <Atmosphere />
      <a className="skip-link" href="#/" onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>skip to content</a>

      <AnimatePresence>
        {waking && (
          <motion.div className="wake-screen" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} aria-label="your buddy is waking up">
            <div className="wake-spirit"><i /><i /></div>
            <p>a little universe, waking up…</p>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="site-header">
        <Link className="brand" to="/" aria-label="Universe Buddy home">
          <span className="brand-symbol"><Orbit size={22} /></span>
          <span>universe<span className="brand-light">buddy</span><span className="brand-dot">✦</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <NavLink to="/space"><Sparkles size={15} />your space</NavLink>
          <NavLink to="/calm"><Wind size={16} />calm corner</NavLink>
          <NavLink to="/help"><HeartHandshake size={16} />human support</NavLink>
        </nav>
        <div className="header-actions">
          <button className="icon-button" onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <NavLink className="icon-button" to="/settings" aria-label="Settings"><Settings size={18} /></NavLink>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname + resetKey}
            className="page-transition"
            initial={reduced ? false : { opacity: 0, y: 12, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reduced ? undefined : { opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: reduced ? 0 : 0.3 }}
          >
            <Suspense fallback={<div className="route-loading" role="status"><span className="thinking-dots"><i /><i /><i /></span>making a little room…</div>}>
              <Routes location={location}>
                <Route path="/" element={<Landing />} />
                <Route path="/meet" element={<Onboarding />} />
                <Route path="/space" element={<Space />} />
                <Route path="/calm" element={<Calm />} />
                <Route path="/sit" element={<Sit />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/help" element={<Help />} />
                <Route path="*" element={
                  <section className="not-found">
                    <h1>a little off orbit.</h1>
                    <p>let's head back to your space.</p>
                    <Link className="button" to="/space">back to buddy</Link>
                  </section>
                } />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <QuickCalm />

      <footer className="site-footer">
        <span><ShieldCheck size={13} /> a personal space. not a substitute for care.</span>
        <div>
          <Link to="/privacy">privacy, in plain words</Link>
          <Link to="/help">need a human?</Link>
        </div>
        <span className="footer-signature">made for your own pace ✧</span>
      </footer>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <NavLink to="/" end><Home size={19} /><span>home</span></NavLink>
        <NavLink to="/space"><Sparkles size={19} /><span>space</span></NavLink>
        <NavLink to="/calm"><Wind size={19} /><span>calm</span></NavLink>
        <NavLink to="/help"><HeartHandshake size={19} /><span>help</span></NavLink>
        <NavLink to="/settings"><Settings size={19} /><span>settings</span></NavLink>
      </nav>
    </MotionConfig>
  );
}
