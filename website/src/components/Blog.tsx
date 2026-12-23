import { useEffect, useRef, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { blogPosts, type BlogPost, type Language } from '../data/content';
import { ui } from '../data/ui';

export function Blog({ language }: { language: Language }) {
  const t = ui[language];
  const month = new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  const [preview, setPreview] = useState<BlogPost | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (preview) dialog.current?.showModal();
  }, [preview]);

  return (
    <section id="blog" className="content-section" aria-labelledby="blog-heading">
      <div className="section-heading">
        <h2 id="blog-heading"><span className="heading-emoji" aria-hidden="true">📷</span>{t.blog}</h2>
      </div>
      {blogPosts.map(post => (
        <article key={post.id} id={post.id} className="blog-post" aria-labelledby={`${post.id}-title`}>
          <header>
            <time dateTime={post.month}>{month.format(new Date(post.month))}</time>
            <h3 id={`${post.id}-title`}><a href={`#${post.id}`}>{post.title[language]}</a></h3>
          </header>
          <button type="button" className="blog-photo" aria-haspopup="dialog"
            aria-label={`${t.viewPhoto} — ${post.title[language]}`} onClick={() => setPreview(post)}>
            <img src={post.photo.src} width={post.photo.width} height={post.photo.height} alt={post.photo.alt[language]} loading="lazy" />
            <span className="zoom-cue" aria-hidden="true"><ZoomIn size={16} /></span>
          </button>
          <div className="blog-copy">
            {post.paragraphs.map(paragraph => <p key={paragraph.en}>{paragraph[language]}</p>)}
          </div>
        </article>
      ))}
      <dialog className="photo-dialog" ref={dialog} aria-labelledby="photo-caption" onClose={() => setPreview(null)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        {preview && (
          <figure>
            <img src={preview.photo.src} alt={preview.photo.alt[language]} />
            <figcaption id="photo-caption">{preview.title[language]} · {month.format(new Date(preview.month))}</figcaption>
            <button type="button" aria-label={t.closePhoto} onClick={() => dialog.current?.close()}>
              <X size={20} />
            </button>
          </figure>
        )}
      </dialog>
    </section>
  );
}
