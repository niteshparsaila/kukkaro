import { useEffect, useRef } from 'react';
import { X, Check, ChefHat, ArrowRight } from 'lucide-react';
import { cuisines } from '../shared/catalogue.mjs';

export function Logo() {
  return (
    <span className="logo">
      <svg width="41" height="42" viewBox="0 0 44 44" fill="none" aria-hidden>
        <g
          transform="rotate(-10 22 22)"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path
            d="M9 31V23C0 20 2 6 13 9C16 1 28 1 31 9C42 6 44 20 35 23V31Q22 34 9 31Z"
            fill="currentColor"
          />
          <path d="M10 36Q22 39 34 36" />
          <path d="M16 22Q22 29 28 22" stroke="white" strokeWidth="2.6" />
          <path stroke="white" strokeWidth="3.5" d="M15 16v.6M29 16v.6" />
        </g>
      </svg>
      Kukkaro
    </span>
  );
}
export function Picture({ index }) {
  return (
    <span aria-hidden className="picture">
      <span
        style={{ backgroundPosition: (index % 2) * 100 + '% ' + Math.floor(index / 2) * 50 + '%' }}
      />
    </span>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="dialogBody">
        <div className="row apart">
          <h2>{title}</h2>
          <button className="close" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Action({ children, onClick, disabled = false, arrow = true }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="primary">
      {children}
      {arrow && <ArrowRight size={19} />}
    </button>
  );
}
export function CheckRow({ checked, change, children }) {
  return (
    <label className="checkRow">
      <input type="checkbox" checked={!!checked} onChange={(e) => change(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
export function Chips({ values, value, change }) {
  return (
    <div className="chips">
      {values.map((a) => (
        <button key={a} aria-pressed={value === a} onClick={() => change(a)}>
          {a}
        </button>
      ))}
    </div>
  );
}
export function Field({ label, value, change, placeholder, type = 'text', ...options }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
        type={type}
        {...options}
      />
    </label>
  );
}
export const toggle = (xs, a) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]);
export function Person({ name = 'Anita Rao', sub = 'Verified cook', chef = true }) {
  return (
    <div className="row person">
      <span className="avatar">{chef ? <ChefHat /> : name.substring(0, 1)}</span>
      <div>
        <strong>{name}</strong>
        <div className="muted small">{sub}</div>
      </div>
    </div>
  );
}
export function CuisinePicker({ selection, change }) {
  return (
    <div className="foodgrid">
      {[...cuisines, 'All cuisines'].map((name, index) => {
        const all = name === 'All cuisines',
          selected = all ? selection.length === cuisines.length : selection.includes(name);
        return (
          <button
            key={name}
            className="food"
            aria-pressed={selected}
            onClick={() => change(all ? (selected ? [] : cuisines) : toggle(selection, name))}
          >
            <Picture index={index} />
            <span className="foodLabel">
              {name}
              <span className="plus">
                {selected ? (
                  <Check strokeWidth={3} size={17} />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
                    <path
                      d="M3.5 9h11M9 3.5v11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
