import React, { useEffect, useRef, useState } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Activity, Anchor, ChevronRight, Command, Layout, ShieldCheck, X, Zap } from 'lucide-react';
import {
  AppBar,
  Button,
  Frame,
  GroupBox,
  MenuList,
  MenuListItem,
  ScrollView,
  Separator,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader,
} from 'react95';
import { COLOR, SPACE, TYPE } from '../ds';
import logoSvg from '../../svg/Pandatrade.svg';

type DesktopWindowId = 'wizard' | 'preview' | 'workflow' | 'cta';

// Last entry starts as the "active" (top z-index, blue titlebar) window — the Setup Wizard is
// the primary hero content, so it should read as focused before anyone's touched anything.
const WINDOW_IDS: DesktopWindowId[] = ['cta', 'workflow', 'preview', 'wizard'];

const WINDOW_TITLES: Record<DesktopWindowId, string> = {
  wizard: 'Setup Wizard',
  preview: 'terminal_preview.png',
  workflow: 'Program Manager',
  cta: 'Ready to trade?',
};

// Rest position/size for each window on the desktop canvas. Percent top/left so it scales with
// viewport; clamp() on width so it never gets crushed on a narrower "desktop" (down to the
// 1024px cutoff below) or bloated on an ultrawide. Deliberately left free to overlap a little at
// these rest positions — that's the cascading-windows look a real desktop has, and it's why
// dragging exists: nudge whatever's in your way instead of the layout trying to pre-avoid it.
const WINDOW_LAYOUT: Record<DesktopWindowId, React.CSSProperties> = {
  wizard: { top: '5%', left: '3%', width: 'clamp(20rem, 28vw, 26rem)' },
  preview: { top: '5%', left: '55%', width: 'clamp(16rem, 24vw, 21rem)' },
  workflow: { top: '62%', left: '3%', width: 'clamp(20rem, 28vw, 26rem)' },
  cta: { top: '68%', left: '55%', width: 'clamp(16rem, 24vw, 21rem)' },
};

const DESKTOP_BREAKPOINT = '(min-width: 1024px)';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  // Real Win95 lets you drag any window anywhere, and whichever one you touch pops to the
  // front with an "active" (blue) titlebar while the rest go gray — that focus behavior sells
  // the desktop illusion at least as much as the dragging itself, so both are wired together
  // here rather than just bolting on `drag`.
  const [zOrder, setZOrder] = useState<DesktopWindowId[]>(WINDOW_IDS);
  const activeWindow = zOrder[zOrder.length - 1];
  const bringToFront = (id: DesktopWindowId) => {
    setZOrder((prev) => (prev[prev.length - 1] === id ? prev : [...prev.filter((w) => w !== id), id]));
  };

  // Below this, there's no real desktop-sized canvas to roam a freely-dragged window across, and
  // touch-drag fights the page's own scroll — so under the cutoff this renders as a plain
  // scrolling stack of static windows instead (see the very bottom of this component).
  const [isDesktopLayout, setIsDesktopLayout] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_BREAKPOINT).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_BREAKPOINT);
    const onChange = (e: MediaQueryListEvent) => setIsDesktopLayout(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const desktopCanvasRef = useRef<HTMLDivElement>(null);
  const wizardControls = useDragControls();
  const previewControls = useDragControls();
  const workflowControls = useDragControls();
  const ctaControls = useDragControls();
  const dragControlsById: Record<DesktopWindowId, ReturnType<typeof useDragControls>> = {
    wizard: wizardControls,
    preview: previewControls,
    workflow: workflowControls,
    cta: ctaControls,
  };

  // One place computing the drag/focus wiring for all four windows, keyed by id, so the JSX
  // below stays about layout/content rather than repeating this four times. Every window shares
  // the SAME drag constraint (the whole canvas) — free movement anywhere on the desktop, not a
  // cramped per-window wiggle box.
  const desktopWindow = (id: DesktopWindowId) => ({
    motionProps: {
      drag: true,
      dragControls: dragControlsById[id],
      dragListener: false,
      dragMomentum: false,
      dragElastic: 0.15,
      dragConstraints: desktopCanvasRef,
      onPointerDown: () => bringToFront(id),
      style: { position: 'absolute' as const, zIndex: zOrder.indexOf(id) + 1, ...WINDOW_LAYOUT[id] },
    },
    headerProps: {
      active: activeWindow === id,
      onPointerDown: (e: React.PointerEvent) => {
        bringToFront(id);
        dragControlsById[id].start(e);
      },
      style: { cursor: 'grab' },
    },
  });

  const wizard = desktopWindow('wizard');
  const preview = desktopWindow('preview');
  const workflow = desktopWindow('workflow');
  const cta = desktopWindow('cta');

  useEffect(() => {
    document.title = 'PandaTrade | Upstox API Trading Terminal for Indian Markets';

    const ensureMeta = (name: string, content: string, property = false) => {
      const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        if (property) {
          tag.setAttribute('property', name);
        } else {
          tag.setAttribute('name', name);
        }
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    ensureMeta(
      'description',
      'PandaTrade is an Upstox API trading terminal for Indian markets with live watchlists, charts, options chain, orders, positions, holdings, and desktop-first workflows.'
    );
    ensureMeta(
      'keywords',
      'Upstox API, Upstox trading terminal, Upstox API trading app, Indian stock market terminal, options chain Upstox, trading dashboard India, watchlist orders positions holdings'
    );
    ensureMeta('og:title', 'PandaTrade | Upstox API Trading Terminal for Indian Markets', true);
    ensureMeta(
      'og:description',
      'Desktop-first trading terminal built around the Upstox API with watchlists, charts, options chain, orders, positions, and holdings.',
      true
    );
  }, []);

  if (!isDesktopLayout) {
    return <MobileLanding navigate={navigate} />;
  }

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: COLOR.bg.base }}>
      <TopNav navigate={navigate} style={{ zIndex: 50 }} />

      <div
        ref={desktopCanvasRef}
        style={{ position: 'absolute', top: '2.875rem', bottom: '2.5rem', left: 0, right: 0, overflow: 'hidden' }}
      >
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.28 }} {...wizard.motionProps}>
          <Window shadow style={{ width: '100%' }}>
            <WindowHeader {...wizard.headerProps} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...wizard.headerProps.style }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>PandaTrade — Setup Wizard</span>
              <Button size="sm" square aria-hidden="true" tabIndex={-1} onPointerDown={(e) => e.stopPropagation()}>
                <X size={12} />
              </Button>
            </WindowHeader>
            <WindowContent>
              <WizardContent navigate={navigate} />
            </WindowContent>
          </Window>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.28, delay: 0.06 }} {...preview.motionProps}>
          <Window shadow style={{ width: '100%' }}>
            <WindowHeader {...preview.headerProps} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...preview.headerProps.style }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>terminal_preview.png</span>
              <Button size="sm" square aria-hidden="true" tabIndex={-1} onPointerDown={(e) => e.stopPropagation()}>
                <X size={12} />
              </Button>
            </WindowHeader>
            <WindowContent style={{ padding: SPACE[3] }}>
              <PreviewContent />
            </WindowContent>
          </Window>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.28, delay: 0.12 }} {...workflow.motionProps}>
          <Window shadow style={{ width: '100%' }}>
            <WindowHeader {...workflow.headerProps} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...workflow.headerProps.style }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>Upstox API workflow.grp — Program Manager</span>
              <Button size="sm" square aria-hidden="true" tabIndex={-1} onPointerDown={(e) => e.stopPropagation()}>
                <X size={12} />
              </Button>
            </WindowHeader>
            <WindowContent>
              <WorkflowContent compact />
            </WindowContent>
          </Window>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.28, delay: 0.18 }} {...cta.motionProps}>
          <Window shadow style={{ width: '100%' }}>
            <WindowHeader {...cta.headerProps} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...cta.headerProps.style }}>
              <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>Ready to trade?</span>
              <Button size="sm" square aria-hidden="true" tabIndex={-1} onPointerDown={(e) => e.stopPropagation()}>
                <X size={12} />
              </Button>
            </WindowHeader>
            <WindowContent>
              <CtaContent navigate={navigate} compact />
            </WindowContent>
          </Window>
        </motion.div>
      </div>

      <AppBar style={{ top: 'auto', bottom: 0, zIndex: 50 }}>
        <Toolbar noPadding style={{ justifyContent: 'space-between', padding: '0 0.5rem', minHeight: '2.5rem', gap: SPACE[2] }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], minWidth: 0 }}>
            <Button primary size="sm" onClick={() => navigate('/app')} style={{ fontWeight: TYPE.weight.bold, flexShrink: 0 }}>
              <img src={logoSvg} alt="" style={{ height: '0.8rem', marginRight: SPACE[1], objectFit: 'contain' }} />
              Start
            </Button>
            <Separator orientation="vertical" />
            <div style={{ display: 'flex', gap: SPACE[1], minWidth: 0, overflow: 'hidden' }}>
              {WINDOW_IDS.map((id) => (
                <Button
                  key={id}
                  variant="thin"
                  active={activeWindow === id}
                  size="sm"
                  onClick={() => bringToFront(id)}
                  style={{ maxWidth: '9rem', flexShrink: 0 }}
                >
                  {/* react95's Button is display:inline-flex — text-overflow:ellipsis on the
                      button itself doesn't reliably ellipsize a flex child, it just hard-clips
                      from an inconsistent edge. Needs its own block-level box. */}
                  <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {WINDOW_TITLES[id]}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], flexShrink: 0 }}>
            <Frame variant="status" style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1], padding: `${SPACE[0.5]} ${SPACE[2]}` }}>
              <span style={{ width: 6, height: 6, background: COLOR.semantic.up, display: 'inline-block' }} />
              <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.up }}>Live</span>
            </Frame>
            <Frame variant="status" style={{ padding: `${SPACE[0.5]} ${SPACE[2]}` }}>
              <span style={{ fontSize: TYPE.size.xs, fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.bold, color: COLOR.text.primary }}>
                {clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </Frame>
          </div>
        </Toolbar>
      </AppBar>
    </div>
  );
};

const TopNav: React.FC<{ navigate: (path: string) => void; style?: React.CSSProperties }> = ({ navigate, style }) => (
  <AppBar style={style}>
    <Toolbar className="nav-toolbar" style={{ justifyContent: 'space-between', padding: '0 2rem', minHeight: '2.75rem', gap: SPACE[2] }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], minWidth: 0 }}>
        <img src={logoSvg} alt="PandaTrade" style={{ height: '1.125rem', objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, minWidth: 0 }}>
          <span style={{ fontSize: TYPE.size.sm, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, whiteSpace: 'nowrap' }}>Pandatrade</span>
          {/* Hidden below ~420px (see the mobile <style> block) — at that width there isn't
              room for the tagline next to the logo without it colliding with the button. */}
          <span className="nav-tagline" style={{ fontSize: TYPE.size.xs, color: COLOR.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Upstox API trading terminal
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[4], flexShrink: 0 }}>
        {/* Hidden below ~640px — pure marketing copy, first to go when space is tight. */}
        <span className="nav-market-tag" style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.secondary, whiteSpace: 'nowrap' }}>
          Built for Indian markets
        </span>
        <Button primary size="sm" onClick={() => navigate('/app')} style={{ flexShrink: 0 }}>
          Open app
        </Button>
      </div>
    </Toolbar>
  </AppBar>
);

const WizardContent: React.FC<{ navigate: (path: string) => void }> = ({ navigate }) => (
  <>
    <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], marginBottom: SPACE[4], flexWrap: 'wrap' }}>
      <Frame variant="button" style={{ padding: `${SPACE[0.5]} ${SPACE[2]}` }}>
        <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold }}>CTRL + K</span>
      </Frame>
      <Frame variant="status" style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1], padding: `${SPACE[0.5]} ${SPACE[2]}` }}>
        <span style={{ width: 6, height: 6, background: COLOR.semantic.info, display: 'inline-block' }} />
        <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.info }}>
          Built around the Upstox API
        </span>
      </Frame>
    </div>

    <h1
      className="hero-title"
      style={{
        fontSize: TYPE.size['3xl'],
        fontWeight: TYPE.weight.bold,
        margin: 0,
        lineHeight: TYPE.lineHeight.tight,
        color: COLOR.text.primary,
      }}
    >
      Upstox API trading terminal.
    </h1>

    <p
      className="hero-subtitle"
      style={{
        fontSize: TYPE.size.md,
        color: COLOR.text.secondary,
        margin: `${SPACE[3]} 0 ${SPACE[5]} 0`,
        lineHeight: TYPE.lineHeight.relaxed,
        maxWidth: '34rem',
      }}
    >
      PandaTrade is a desktop-first trading terminal for Indian markets with Upstox API connectivity, live watchlists, charting, options chain workflows, and fast access to orders, positions, and holdings.
    </p>

    <div style={{ display: 'flex', gap: SPACE[3], flexWrap: 'wrap', marginBottom: SPACE[5] }}>
      <Button primary size="md" onClick={() => navigate('/app')}>
        Enter terminal <ChevronRight size={14} style={{ marginLeft: SPACE[1] }} />
      </Button>
      <Button size="md" onClick={() => navigate('/api')}>
        Login with Upstox
      </Button>
    </div>

    <GroupBox label="System status">
      <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
        <StatusRow label="Broker connectivity" value="Upstox API login + session flow" />
        <StatusRow label="Workspace" value="Watchlist, chart, orders, positions, holdings" />
        <StatusRow label="Market tools" value="Options chain, symbol search, terminal widgets" />
        <Separator />
        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
          <span style={{ width: 8, height: 8, background: COLOR.semantic.up, display: 'inline-block' }} />
          <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.up }}>
            Desktop-first trading workflow — Live
          </span>
        </div>
      </div>
    </GroupBox>
  </>
);

const PreviewContent: React.FC = () => (
  <Frame variant="field" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
    <img
      src="/terminal_preview.png"
      alt="PandaTrade Upstox API trading terminal preview"
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.opacity = '0';
      }}
    />
  </Frame>
);

const WorkflowContent: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const grid = (
    <div
      className={compact ? undefined : 'feature-grid'}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${compact ? 2 : 3}, minmax(0, 1fr))`, gap: compact ? SPACE[3] : SPACE[4] }}
    >
      <FeatureCard icon={<Zap size={20} color={COLOR.semantic.info} />} title="Upstox API Login" desc="Authenticate your Upstox API session from the terminal and move straight into live market workflows." />
      <FeatureCard icon={<Anchor size={20} color={COLOR.semantic.warning} />} title="Live Watchlists" desc="Track Indian market symbols with hover actions, fast navigation, and compact quote density." />
      <FeatureCard icon={<Activity size={20} color={COLOR.semantic.down} />} title="Chart + Options Chain" desc="Review price action and options chain data inside the same Upstox trading workspace." />
      <FeatureCard icon={<Command size={20} color={COLOR.text.primary} />} title="Orders + Positions" desc="Keep orders, positions, and holdings grouped together for account monitoring and quick review." />
      <FeatureCard icon={<ShieldCheck size={20} color={COLOR.semantic.up} />} title="Secure Broker Bridge" desc="Provider setup follows the same terminal shell while keeping the Upstox API flow clear and accessible." />
      <FeatureCard icon={<Layout size={20} color={COLOR.text.secondary} />} title="Desktop Trading Layout" desc="A modular layout keeps the watchlist, chart, and account stack visible without wasting screen space." />
    </div>
  );

  return (
    <>
      <p style={{ fontSize: TYPE.size.sm, color: COLOR.text.secondary, margin: `0 0 ${compact ? SPACE[3] : SPACE[5]} 0`, maxWidth: '46rem' }}>
        A single desktop trading surface for market monitoring, chart analysis, and account actions in Indian markets.
      </p>
      {/* ScrollView's inner content div is height:100% — that only resolves against a definite
          parent height, so this MUST be `height`, not `maxHeight` (which leaves nothing to
          actually clip against and the window just grows to fit all six cards). */}
      {compact ? <ScrollView style={{ height: '16rem' }}>{grid}</ScrollView> : grid}
    </>
  );
};

const CtaContent: React.FC<{ navigate: (path: string) => void; compact?: boolean }> = ({ navigate, compact = false }) => (
  <div
    className={compact ? undefined : 'cta-row'}
    style={{
      display: 'flex',
      flexDirection: compact ? 'column' : 'row',
      justifyContent: 'space-between',
      alignItems: compact ? 'flex-start' : 'center',
      gap: SPACE[4],
      flexWrap: 'wrap',
    }}
  >
    <div>
      <span style={{ display: 'block', fontSize: compact ? TYPE.size.lg : TYPE.size['2xl'], fontWeight: TYPE.weight.bold, color: COLOR.text.primary }}>
        Ready to trade through the Upstox API?
      </span>
      <span style={{ display: 'block', fontSize: TYPE.size.sm, color: COLOR.text.secondary, marginTop: SPACE[2] }}>
        Launch the trading terminal or move directly into Upstox API login and configuration.
      </span>
    </div>
    <div style={{ display: 'flex', gap: SPACE[2] }}>
      <Button primary size="md" onClick={() => navigate('/app')}>
        Enter terminal
      </Button>
      <Button size="md" onClick={() => navigate('/api')}>
        Open setup
      </Button>
    </div>
  </div>
);

// Below the 1024px desktop-canvas cutoff — a plain scrolling stack of static (non-draggable)
// windows. A fixed-viewport freely-dragged desktop needs room to roam and a mouse to roam with;
// neither holds on a phone or a narrow tablet, so this reuses the exact same window content in
// the exact same react95 chrome, just laid out in normal document flow instead.
const MobileLanding: React.FC<{ navigate: (path: string) => void }> = ({ navigate }) => (
  <div style={{ minHeight: '100vh', background: COLOR.bg.base, overflowX: 'hidden' }}>
    <TopNav navigate={navigate} />

    <section className="hero-section" style={{ paddingTop: '6rem', paddingBottom: '4rem', paddingLeft: '2rem', paddingRight: '2rem', maxWidth: '84rem', margin: '0 auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <Window style={{ width: '100%' }}>
          <WindowHeader style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>PandaTrade — Setup Wizard</span>
            <Button size="sm" square aria-hidden="true" tabIndex={-1}>
              <X size={12} />
            </Button>
          </WindowHeader>
          <WindowContent>
            <WizardContent navigate={navigate} />
          </WindowContent>
        </Window>

        <Window style={{ width: '100%' }}>
          <WindowHeader style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>terminal_preview.png</span>
            <Button size="sm" square aria-hidden="true" tabIndex={-1}>
              <X size={12} />
            </Button>
          </WindowHeader>
          <WindowContent style={{ padding: SPACE[3] }}>
            <PreviewContent />
          </WindowContent>
        </Window>
      </div>
    </section>

    <section style={{ padding: '0 2rem 4rem 2rem', maxWidth: '84rem', margin: '0 auto' }}>
      <Window style={{ width: '100%' }}>
        <WindowHeader style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>Upstox API workflow.grp — Program Manager</span>
          <Button size="sm" square aria-hidden="true" tabIndex={-1}>
            <X size={12} />
          </Button>
        </WindowHeader>
        <WindowContent>
          <WorkflowContent />
        </WindowContent>
      </Window>
    </section>

    <section style={{ padding: '0 2rem 4rem 2rem', maxWidth: '84rem', margin: '0 auto' }}>
      <Window style={{ width: '100%' }}>
        <WindowHeader>
          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>Ready to trade?</span>
        </WindowHeader>
        <WindowContent>
          <CtaContent navigate={navigate} />
        </WindowContent>
      </Window>
    </section>

    <footer style={{ padding: '1rem 2rem 3rem 2rem' }}>
      <div className="footer-grid" style={{ maxWidth: '84rem', margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) repeat(3, minmax(0, 1fr))', gap: SPACE[6] }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
            <img src={logoSvg} alt="PandaTrade" style={{ height: '1rem', objectFit: 'contain' }} />
            <span style={{ fontSize: TYPE.size.sm, fontWeight: TYPE.weight.bold, color: COLOR.text.onBase }}>Pandatrade</span>
          </div>
          <p style={{ color: COLOR.text.onBase, opacity: 0.8, fontSize: TYPE.size.xs, lineHeight: '1.6', marginTop: SPACE[3], maxWidth: '20rem' }}>
            PandaTrade combines a terminal-style interface with Upstox API connectivity for watchlists, charts, options chain review, and account actions.
          </p>
        </div>

        <FooterColumn title="Platform" items={['Upstox API Terminal', 'Trading Layout', 'Charting Workspace', 'Account Monitoring']} />
        <FooterColumn title="Core flows" items={['Upstox Login', 'Watchlists', 'Options Chain', 'Orders, Positions & Holdings']} />
        <FooterColumn title="System" items={['Broker Config', 'Privacy Policy', 'Service Terms', 'Terminal Status']} />
      </div>

      <Frame
        variant="status"
        style={{
          maxWidth: '84rem',
          margin: `${SPACE[6]} auto 0 auto`,
          display: 'flex',
          alignItems: 'center',
          gap: SPACE[3],
          padding: `${SPACE[1]} ${SPACE[3]}`,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.secondary }}>© 2026 PandaTrade Systems. All rights reserved.</span>
        <Separator orientation="vertical" />
        <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.secondary, fontWeight: TYPE.weight.bold }}>Stable build v2.0.431</span>
        <Separator orientation="vertical" />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1] }}>
          <span style={{ width: 6, height: 6, background: COLOR.semantic.up, display: 'inline-block' }} />
          <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.up }}>Live</span>
        </span>
      </Frame>
    </footer>

    <style>{`
      @media (max-width: 768px) {
        .nav-toolbar { padding: 0 1rem !important; }
        .hero-title { font-size: 1.75rem !important; }
        .hero-subtitle { font-size: 0.875rem !important; }
        .feature-grid { grid-template-columns: 1fr !important; }
        .footer-grid { grid-template-columns: 1fr !important; gap: 2rem !important; }
        .hero-section { padding-top: 5rem !important; }
        .cta-row { flex-direction: column !important; align-items: flex-start !important; }
      }
      @media (max-width: 640px) {
        .nav-market-tag { display: none !important; }
      }
      @media (max-width: 420px) {
        .nav-tagline { display: none !important; }
      }
      @media (min-width: 769px) and (max-width: 1023px) {
        .feature-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
      }
    `}</style>
  </div>
);

const StatusRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: SPACE[3], flexWrap: 'wrap' }}>
    <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.muted }}>{label}</span>
    <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.primary, textAlign: 'right' }}>{value}</span>
  </div>
);

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; desc: string }> = ({ icon, title, desc }) => (
  <Frame variant="button" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2], padding: SPACE[4] }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '2.5rem', height: '2.5rem' }}>{icon}</div>
    <span style={{ fontSize: TYPE.size.md, fontWeight: TYPE.weight.bold, color: COLOR.text.primary }}>{title}</span>
    <span style={{ fontSize: TYPE.size.sm, color: COLOR.text.secondary, lineHeight: TYPE.lineHeight.relaxed }}>{desc}</span>
  </Frame>
);

const FooterColumn: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
  <div>
    <span style={{ display: 'block', color: COLOR.text.onBase, fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, marginBottom: SPACE[2] }}>
      {title}
    </span>
    <MenuList fullWidth>
      {items.map((item) => (
        <MenuListItem key={item} size="sm">
          {item}
        </MenuListItem>
      ))}
    </MenuList>
  </div>
);

export default LandingPage;
