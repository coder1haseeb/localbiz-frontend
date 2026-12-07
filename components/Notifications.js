'use client';

import { useEffect, useRef, useState } from 'react';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());
  const sequence = useRef(0);
  const container = useRef(null);
  const dismiss = id => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems(previous => previous.filter(item => item.id !== id));
  };
  useEffect(() => {
    const timerMap = timers.current;
    const show = event => {
      if (!event.detail?.message) return;
      const id = ++sequence.current;
      // Use the browser's top layer so feedback also appears above edit dialogs.
      if (container.current?.showPopover) {
        if (container.current.matches(':popover-open')) container.current.hidePopover();
        container.current.showPopover();
      }
      setItems(previous => [...previous.slice(-2), { id, message: event.detail.message, type: event.detail.type }]);
      timerMap.set(id, setTimeout(() => dismiss(id), 5000));
    };
    window.addEventListener('localbiz:notification', show);
    return () => {
      window.removeEventListener('localbiz:notification', show);
      timerMap.forEach(clearTimeout);
      timerMap.clear();
    };
  }, []);
  return <div ref={container} popover="manual" className="site-notifications" aria-label="Notifications" aria-live="polite" aria-relevant="additions">
    {items.map(item => <div key={item.id} role={item.type === 'error' ? 'alert' : 'status'} className={`site-notification site-notification-${item.type}`}>
      <p>{item.message}</p><button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss notification">Dismiss</button>
    </div>)}
  </div>;
}
