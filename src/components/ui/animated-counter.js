import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

export function AnimatedCounter({ value, prefix = '', suffix = '', decimals = 0, className = '' }) {
  const [mounted, setMounted] = useState(false);
  
  const springValue = useSpring(0, {
    bounce: 0,
    duration: 1500, // 1.5 second animation
  });

  useEffect(() => {
    springValue.set(value);
    setMounted(true);
  }, [value, springValue]);

  const displayValue = useTransform(springValue, (current) => {
    return Number(current).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  });

  // Render initial value on server/first paint to avoid flash of 0 if preferred,
  // but since we want the tick-up effect on mount, we let it start from 0.
  
  return (
    <span className={className}>
      {prefix}
      <motion.span>{displayValue}</motion.span>
      {suffix}
    </span>
  );
}
