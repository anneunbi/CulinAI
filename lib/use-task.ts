import { useCallback, useEffect, useRef, useState } from 'react';
import { FriendlyError } from './jobs';

/** Runs one cancellable task at a time, and keeps its stage and error for the page to show. */
export function useTask<Stage extends string>() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setStage(null);
  }, []);

  const run = useCallback(async (first: Stage, task: (signal: AbortSignal) => Promise<void>) => {
    controller.current?.abort();
    const mine = (controller.current = new AbortController());
    setError('');
    setStage(first);
    try {
      await task(mine.signal);
    } catch (problem) {
      if (mine.signal.aborted) return;
      if (!(problem instanceof FriendlyError)) console.error(problem);
      setError(problem instanceof FriendlyError ? problem.message : 'Something went wrong. Please try again.');
    }
    if (controller.current === mine) {
      controller.current = null;
      setStage(null);
    }
  }, []);

  useEffect(() => () => controller.current?.abort(), []);
  return { stage, error, run, cancel, clearError: useCallback(() => setError(''), []) };
}
