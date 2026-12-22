import { useEffect, useState } from "react";

/** Whether the element in `ref` has come into view, once; `amount` (0–1) is how much of it must show. */
export default function useSeen(ref, amount = 0) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: amount });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, amount, seen]);
  return seen;
}
