import { useRef, useState } from 'react';
import { scanReceipt } from '../utils/scan';

const IDLE = { status: 'idle', error: '', photo: null, unclear: false, noTotal: false };

export const useScan = (onReceipt) => {
  const [state, setState] = useState(IDLE);
  const run = useRef(0);
  const latest = useRef(onReceipt);
  // eslint-disable-next-line react-hooks/refs -- a scan outlives the render that started it
  latest.current = onReceipt;

  const show = (next) => setState((prev) => {
    if (prev.photo && prev.photo !== next.photo) URL.revokeObjectURL(prev.photo);
    return next;
  });

  const clear = () => {
    run.current += 1;
    show(IDLE);
  };

  const start = async (file) => {
    run.current += 1;
    const id = run.current;
    const photo = URL.createObjectURL(file);
    const set = (status, more = {}) => { if (run.current === id) show({ ...IDLE, status, photo, ...more }); };
    set('loading');
    try {
      const receipt = await scanReceipt(file, (stage) => set(stage));
      if (run.current !== id) return;
      if (receipt.items.length === 0) {
        set('error', { error: 'I couldn’t find any prices in that photo. Lay the receipt flat, use good light and fill the screen with it. You can also paste the text or type the items in.' });
        return;
      }
      set('done', { unclear: receipt.unclear === true, noTotal: receipt.total === null && !receipt.matches });
      latest.current(receipt);
    } catch (error) {
      console.error(error);
      set('error', {
        error: navigator.onLine === false
          ? 'You’re offline. The scanner needs internet the first time. You can still type the items in.'
          : 'The scanner couldn’t read that photo on this device. You can paste the text or type the items in.',
      });
    }
  };

  return { ...state, busy: ['loading', 'reading', 'retrying'].includes(state.status), start, clear };
};
