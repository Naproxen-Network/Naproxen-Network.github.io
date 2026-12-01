import { useCallback, useEffect, useRef, useState } from 'react';
import { Globe2, Maximize2, Minimize2 } from 'lucide-react';
import { analytics } from '../data/analytics';
import type { Language } from '../data/content';
import { ui } from '../data/ui';

function OfficialEmbed({ html, id, expanded = false }: { html: string; id: string; expanded?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = host.current;
    const stage = container?.parentElement;
    if (!container || !stage || id !== 'visitor-map-embed' || !html.includes('waust.at/m.js')) return;
    // Keep the background and geographic markers in the same coordinate system.
    const updateSize = () => container.style.setProperty('--map-scale', String(Math.min(
      stage.clientWidth / 250, expanded ? stage.clientHeight / 125 : 1,
    )));
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [html, id, expanded]);
  useEffect(() => {
    const container = host.current;
    if (!container || !html) return;
    let mounted = false;
    const mount = () => {
      if (mounted) return;
      mounted = true;
      container.innerHTML = html;
      // innerHTML does not run scripts. Re-create the exact official script tags.
      for (const old of container.querySelectorAll('script')) {
        const script = document.createElement('script');
        for (const attr of old.attributes) script.setAttribute(attr.name, attr.value);
        script.textContent = old.textContent;
        old.replaceWith(script);
      }
    };
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { mount(); observer.disconnect(); }
    }, { rootMargin: '200px' });
    observer.observe(container);
    return () => { observer.disconnect(); container.replaceChildren(); };
  }, [html, id]);
  return <div ref={host} id={id} className="official-embed" inert={id === 'visitor-map-embed' && !expanded} data-provider={html.includes('waust.at/m.js') ? 'whos.amung.us' : undefined} />;
}

export function VisitorMap({ language }: { language: Language }) {
  const t = ui[language];
  const mapEmbed = analytics.mapmyvisitorsEmbedHtml || analytics.whosAmungUsMapEmbedHtml;
  const [expanded, setExpanded] = useState(false);
  const viewer = useRef<HTMLDivElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const nativeFullscreen = useRef(false);

  const closeMap = useCallback(() => {
    setExpanded(false);
    if (document.fullscreenElement === viewer.current) {
      void document.exitFullscreen().catch(() => { /* The browser may already be exiting. */ });
    }
  }, []);

  const openMap = () => {
    setExpanded(true);
    // Keep the same live widget mounted, so opening the map never records a second visit.
    // Unsupported or denied fullscreen falls back to the full-window viewer.
    void viewer.current?.requestFullscreen?.()
      .then(() => { nativeFullscreen.current = true; })
      .catch(() => {});
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      if (document.fullscreenElement === viewer.current) nativeFullscreen.current = true;
      else if (nativeFullscreen.current) {
        nativeFullscreen.current = false;
        setExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMap();
      } else if (event.key === 'Tab') {
        const controls = Array.from(viewer.current?.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]') ?? [])
          .filter(element => !element.hasAttribute('disabled') && element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      openButton.current?.focus({ preventScroll: true });
    };
  }, [expanded, closeMap]);

  return <section className="visitor-section" aria-label={t.visitor}>
    <h3>{t.visitor}</h3>
    {mapEmbed
      ? <div ref={viewer} className={`visitor-map-viewer${expanded ? ' is-expanded' : ''}`} role={expanded ? 'dialog' : undefined} aria-modal={expanded ? true : undefined} aria-label={expanded ? t.visitor : undefined}>
        {expanded && <div className="visitor-map-toolbar">
          <h3>{t.visitor}</h3>
          <button ref={closeButton} type="button" className="visitor-map-close" onClick={closeMap}>
            <Minimize2 size={18} aria-hidden="true" />{t.mapExitFullscreen}
          </button>
        </div>}
        <div className="visitor-map-stage">
          <OfficialEmbed html={mapEmbed} id="visitor-map-embed" expanded={expanded} />
          <button ref={openButton} type="button" className="visitor-map-open" onClick={openMap} aria-label={t.mapFullscreen} title={t.mapFullscreen} aria-haspopup="dialog">
            <span><Maximize2 size={15} aria-hidden="true" />{t.mapFullscreen}</span>
          </button>
        </div>
        {analytics.visitorStatsUrl && <a className="visitor-stats-link" href={analytics.visitorStatsUrl} target="_blank" rel="noopener noreferrer">{language === 'en' ? 'Visitor statistics' : '全球访客统计'} ↗</a>}
      </div>
      : <div className="visitor-placeholder" id="visitor-map-embed">
        <Globe2 size={30} strokeWidth={1.1} aria-hidden="true" />
        <span>{t.mapPending}</span>
        <p>{t.mapDetail}</p>
        <a href="https://mapmyvisitors.com/" target="_blank" rel="noopener noreferrer">MapMyVisitors ↗</a>
      </div>}
    {analytics.whosAmungUsEmbedHtml && <OfficialEmbed html={analytics.whosAmungUsEmbedHtml} id="online-visitors-embed" />}
  </section>;
}
