'use client';

import { useId, useState } from 'react';

export default function PasswordInput({ id, style, ...props }) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id || generatedId;
  return <div className="password-input-wrap relative w-full">
    <input {...props} id={inputId} type={visible ? 'text' : 'password'}
      style={{ ...style, paddingRight: '3rem' }} />
    <button type="button" disabled={props.disabled} aria-label={visible ? 'Hide password' : 'Show password'}
      aria-controls={inputId} aria-pressed={visible}
      onMouseDown={event => event.preventDefault()}
      onClick={() => setVisible(previous => !previous)}
      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
      <span className="material-symbols-outlined text-xl" aria-hidden="true">{visible ? 'visibility_off' : 'visibility'}</span>
    </button>
  </div>;
}
