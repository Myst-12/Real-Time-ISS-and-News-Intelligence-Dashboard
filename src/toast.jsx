import { useState, useCallback } from 'react';

let toastId = 0;

const listeners = new Set();
let toasts = [];

function notify(message, type = 'info') {
  const id = ++toastId;
  toasts = [...toasts, { id, message, type }];
  listeners.forEach(fn => fn([...toasts]));
  setTimeout(() => {
    toasts = toasts.filter(t => t.id !== id);
    listeners.forEach(fn => fn([...toasts]));
  }, 3500);
}

export const toast = {
  success: (msg) => notify(msg, 'success'),
  error: (msg) => notify(msg, 'error'),
  info: (msg) => notify(msg, 'info'),
};

export function ToastContainer() {
  const [list, setList] = useState([]);
  const update = useCallback((t) => setList(t), []);

  useState(() => {
    listeners.add(update);
    return () => listeners.delete(update);
  });

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };

  return (
    <div className="toast-container">
      {list.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{icons[t.type]}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
