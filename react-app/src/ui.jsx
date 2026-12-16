import { t } from './i18n'
export const hue = (s = '') => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360

export const Cover = ({ p, className = '' }) =>
  p.images?.[0] ? (
    <img src={p.images[0]} alt="" loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`grid place-items-center text-4xl ${className}`} style={{ background: `linear-gradient(135deg,hsl(${hue(p.category)} 70% 45%),hsl(${(hue(p.category) + 60) % 360} 70% 30%))` }}>🚌</div>
  )

export function Card({ p, fav, onFav, onOpen }) {
  return (
    <article onClick={() => onOpen(p.id)} className="rise group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-navy-900">
      <div className="h-36 overflow-hidden"><Cover p={p} className="h-full w-full transition group-hover:scale-105" /></div>
      <div className="space-y-1.5 p-4">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold text-accent">{p.category}</span>
          <button aria-label="Save" onClick={(e) => { e.stopPropagation(); onFav(p) }} className="text-lg transition active:scale-125">{fav ? '🔖' : '🏷️'}</button>
        </div>
        <h3 className="line-clamp-2 font-bold leading-snug">{p.title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('by')} {p.authorName || 'Unknown'} · 👁 {p.views || 0} · ⬇ {p.downloads || 0}{p.fileSize ? ` · ${p.fileSize}` : ''}</p>
      </div>
    </article>
  )
}

export const Spinner = () => <div className="mx-auto my-16 h-9 w-9 animate-spin rounded-full border-4 border-accent/30 border-t-accent" />
export const Empty = ({ children }) => <p className="py-16 text-center text-slate-500">{children}</p>
export const Screen = ({ icon, title, children }) => (
  <div className="grid min-h-full place-items-center p-8 text-center"><div className="max-w-sm space-y-3"><div className="text-6xl">{icon}</div><h2 className="text-2xl font-extrabold">{title}</h2><div className="text-sm text-slate-500 dark:text-slate-400">{children}</div></div></div>
)
