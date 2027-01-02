import { CSSProperties, ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, X } from 'lucide-react';

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(' ');

/** A titled group. `note` explains the current choice, so options can stay as short as a name. */
export function Section({ title, note, action, children }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold">{title}</h3>
          {action}
        </div>
        {note && <p className="text-[12px] text-subtle">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** A picture with a name. The workhorse of the customizer. */
export function Tile({ label, detail, selected, onClick, children, className }: { label: string; detail?: string; selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'min-w-0 flex flex-col items-center rounded-[10px] px-1 pt-2 pb-2 text-center transition-colors',
        selected ? 'bg-solid shadow-[inset_0_0_0_1.5px_var(--text)]' : 'hover:bg-fill',
        className
      )}
    >
      <span className="flex-1 w-full flex items-center justify-center">{children}</span>
      <span className={cx('mt-1 w-full truncate text-[12px] leading-tight', selected ? 'font-semibold' : 'text-muted')}>{label}</span>
      {detail && <span className="w-full truncate text-[11px] leading-tight text-subtle">{detail}</span>}
    </button>
  );
}

export function TileGrid({ cols = 3, children }: { cols?: 2 | 3 | 4; children: ReactNode }) {
  return (
    <div className={cx('-mx-1.5 grid gap-1', cols === 2 ? 'grid-cols-2' : cols === 3 ? 'grid-cols-3' : 'grid-cols-4')}>{children}</div>
  );
}

export function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: ReadonlyArray<{ id: T; label: string }>; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-fill p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'flex-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[12px] leading-none transition-colors',
            value === o.id ? 'bg-solid font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.1)]' : 'text-muted hover:text-ink'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, detail, checked, onChange }: { label: string; detail?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-4 py-1.5 text-left">
      <span className="min-w-0">
        <span className="block text-[13px] leading-tight">{label}</span>
        {detail && <span className="block text-[12px] leading-tight text-subtle mt-0.5">{detail}</span>}
      </span>
      <span className={cx('relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors', checked ? 'bg-ink' : 'bg-fill-strong')}>
        <span
          className={cx(
            'absolute left-[2px] top-[2px] h-[14px] w-[14px] rounded-full transition-transform',
            checked ? 'translate-x-3 bg-on-ink' : 'bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)]'
          )}
        />
      </span>
    </button>
  );
}

export function Swatches({ label, colors, value, onChange }: { label: string; colors: ReadonlyArray<string>; value: string; onChange: (hex: string) => void }) {
  const known = colors.some((c) => c.toLowerCase() === value.toLowerCase());
  const ring = 'shadow-[0_0_0_2px_var(--surface-solid),0_0_0_3.5px_var(--text)]';
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2.5">
      {colors.map((hex) => {
        const active = hex.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            aria-label={hex}
            aria-pressed={active}
            onClick={() => onChange(hex)}
            className={cx('h-[22px] w-[22px] rounded-full transition-shadow', active ? ring : 'shadow-[inset_0_0_0_1px_rgb(128_128_128/0.35)]')}
            style={{ backgroundColor: hex }}
          />
        );
      })}
      <label
        title="Custom color"
        className={cx('relative flex h-[22px] w-[22px] items-center justify-center rounded-full text-subtle hover:text-ink has-focus-visible:outline-2', known ? 'bg-fill-strong' : ring)}
        style={known ? undefined : { backgroundColor: value }}
      >
        {known && <Plus className="h-3 w-3" />}
        <input type="color" aria-label="Custom color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
    </div>
  );
}

export function Slider({ label, value, min = 0, max = 1, step = 0.02, onChange, className }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; className?: string }) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className={cx('slider', className)}
      style={{ '--value': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
    />
  );
}

export function IconButton({ label, onClick, disabled, children, id, className }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode; id?: string; className?: string }) {
  return (
    <button id={id} type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cx('inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-fill hover:text-ink disabled:pointer-events-none disabled:opacity-35', className)}>
      {children}
    </button>
  );
}

export function Button({ primary, onClick, children, id, className }: { primary?: boolean; onClick: () => void; children: ReactNode; id?: string; className?: string }) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-[background-color,opacity,scale] duration-150 ease-out active:scale-[0.97]',
        primary ? 'bg-ink text-on-ink hover:opacity-85' : 'bg-fill text-ink hover:bg-fill-strong',
        className
      )}
    >
      {children}
    </button>
  );
}

/** Moves focus inside an open list or grid with the arrow keys. */
function arrowTo(items: HTMLElement[], from: HTMLElement | null, key: string): HTMLElement | undefined {
  const at = from ? items.indexOf(from) : -1;
  if (key === 'Home') return items[0];
  if (key === 'End') return items[items.length - 1];
  if (at < 0) return items[0];
  if (key === 'ArrowLeft') return items[Math.max(0, at - 1)];
  if (key === 'ArrowRight') return items[Math.min(items.length - 1, at + 1)];
  // Up and down go by what is on screen, so they work in a grid as well as a list.
  const here = items[at].getBoundingClientRect();
  const sign = key === 'ArrowDown' ? 1 : -1;
  return items
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => (r.top - here.top) * sign > 4)
    .sort((a, b) => (a.r.top - b.r.top) * sign || Math.abs(a.r.left - here.left) - Math.abs(b.r.left - here.left))[0]?.el;
}

/**
 * A button that opens a small list. It floats above the page so no panel can clip it, opens upward
 * when there is no room below, and closes on outside click, Escape, or choosing something.
 */
export function Menu({ id, label, button, align = 'left', width = 224, className, triggerClassName, maxHeight, children }: { maxHeight?: number; id?: string; label: string; button: ReactNode; align?: 'left' | 'right'; width?: number; className?: string; triggerClassName?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties>();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const r = trigger.current.getBoundingClientRect();
    const w = Math.min(width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, align === 'left' ? r.left : r.right - w));
    const below = window.innerHeight - r.bottom - 16;
    const above = r.top - 16;
    const up = below < 260 && above > below;
    setPlace({ left, width: w, maxHeight: Math.min(up ? above : below, maxHeight ?? Infinity), ...(up ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }) });
  }, [open, align, width, maxHeight]);

  // Opened from the keyboard: start on the current choice
  useEffect(() => {
    if (!open || !place || !byKeyboard.current) return;
    byKeyboard.current = false;
    (sheet.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? sheet.current?.querySelector('button'))?.focus();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => !root.current?.contains(e.target as Node) && !sheet.current?.contains(e.target as Node);
    const onPointer = (e: PointerEvent) => {
      if (outside(e)) setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (outside(e)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(Boolean(sheet.current?.contains(document.activeElement)));
    };
    const onResize = () => setOpen(false);
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') return close(true);
    if (!/^(Arrow|Home|End)/.test(e.key)) return;
    // Arrows steer the list; they shouldn't also type on the keyboard
    e.preventDefault();
    e.stopPropagation();
    const items = [...(sheet.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    arrowTo(items, document.activeElement as HTMLElement, e.key)?.focus();
  };

  return (
    <div ref={root} className={cx('relative', className)}>
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(e) => {
          byKeyboard.current = e.detail === 0;
          setPlace(undefined);
          setOpen(!open);
        }}
        className={cx('inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg px-2 text-[13px] text-muted transition-colors hover:bg-fill hover:text-ink', open && 'bg-fill text-ink', triggerClassName)}
      >
        {button}
      </button>
      {open &&
        createPortal(
          <div
            ref={sheet}
            onKeyDown={onKeyDown}
            onClick={(e) => (e.target as HTMLElement).closest('button') && close(e.detail === 0)}
            className="sheet fixed z-50 overflow-y-auto scroll-thin p-1.5"
            style={place ?? { visibility: 'hidden' }}
          >
            {children}
          </div>,
          document.body
        )}
    </div>
  );
}

/** One choice from a list, in place of the browser's own dropdown. */
export function Select<T extends string | number>({ label, options, value, onChange, align = 'left', width = 220, className }: { label: string; options: ReadonlyArray<{ id: T; label: string }>; value: T; onChange: (id: T) => void; align?: 'left' | 'right'; width?: number; className?: string }) {
  const current = options.find((o) => o.id === value);
  return (
    <Menu
      label={`${label}: ${current?.label ?? ''}`}
      align={align}
      width={width}
      maxHeight={360}
      className={cx('min-w-0', className)}
      triggerClassName="max-w-full"
      button={
        <>
          <span className="truncate">{current?.label}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </>
      }
    >
      {options.map((o) => (
        <MenuItem key={o.id} label={o.label} checked={o.id === value} onClick={() => onChange(o.id)} />
      ))}
    </Menu>
  );
}

export function MenuItem({ id, label, detail, shortcut, checked, onClick }: { id?: string; label: string; detail?: string; shortcut?: string; checked?: boolean; onClick: () => void }) {
  return (
    <button id={id} type="button" aria-pressed={checked} onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left hover:bg-fill">
      <span className="min-w-0 flex-1">
        <span className={cx('block text-[13px]', checked && 'font-semibold')}>{label}</span>
        {detail && <span className="block text-[12px] leading-tight text-subtle">{detail}</span>}
      </span>
      {checked && <Check className="h-3.5 w-3.5 shrink-0" />}
      {shortcut && <span className="shrink-0 text-[12px] text-subtle">{shortcut}</span>}
    </button>
  );
}

export const MenuRule = () => <div className="mx-2.5 my-1.5 h-px bg-line" />;

export function Modal({ title, onClose, width, children }: { title: string; onClose: () => void; width: number; children: ReactNode }) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => before?.focus?.();
  }, []);
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.current) return;
    const items = box.current.querySelectorAll<HTMLElement>('button, input, a[href], select');
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={trap} className="sheet max-h-[90vh] w-full overflow-y-auto scroll-thin p-6 outline-none" style={{ maxWidth: width }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-[18px] font-semibold tracking-[-0.01em]">{title}</h2>
          <IconButton label="Close" onClick={onClose} className="-mr-2">
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}
