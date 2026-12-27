import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

let asked: { at: number; answer: Promise<boolean> } | null = null;

/**
 * Whether the Auto Apply runner is working. While it is not, every job is
 * offered as Smart Apply, the same rule auto-apply-queue enforces. Asked at most
 * once a minute; an unanswered question counts as down, which costs nobody money.
 */
export function isRunnerUp(): Promise<boolean> {
  if (!asked || Date.now() - asked.at > 60_000) {
    asked = {
      at: Date.now(),
      answer: (async () => {
        const { data, error } = await supabase.rpc('apply_worker_alive');
        return !error && data === true;
      })().catch(() => false),
    };
  }
  return asked.answer;
}

/** isRunnerUp for a component; false until the answer arrives. */
export function useRunnerUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    let live = true;
    isRunnerUp().then((answer) => { if (live) setUp(answer); });
    return () => { live = false; };
  }, []);
  return up;
}
