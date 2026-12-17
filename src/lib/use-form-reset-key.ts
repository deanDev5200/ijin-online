"use client";

import { useEffect, useRef, useState } from "react";

/**
 * React 19 resets the DOM of a form after its server action finishes. That reset
 * can clear controlled radios/checkboxes without React re-applying their
 * `checked` prop, and it also clears uncontrolled default values. Remounting
 * the form on every new action state makes React write the persisted values
 * back into the DOM.
 */
export function useFormResetKey(state: unknown): number {
  const [resetKey, setResetKey] = useState(0);
  const previousState = useRef(state);

  useEffect(() => {
    if (previousState.current !== state) {
      previousState.current = state;
      setResetKey((key) => key + 1);
    }
  }, [state]);

  return resetKey;
}
