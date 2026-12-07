'use client';

import { useCallback, useState } from 'react';
import { notify } from './notify';

export function useToastMessage(initial = '') {
  const [message, setMessage] = useState(initial);
  const update = useCallback(value => {
    setMessage(value);
    if (value) notify(value);
  }, []);
  return [message, update];
}
