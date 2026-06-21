export const ease = {
  out:          [0.22, 1.00, 0.36, 1] as const,
  in:           [0.64, 0.00, 0.78, 0.00] as const,
  inOut:        [0.83, 0.00, 0.17, 1.00] as const,
  spring:       { type: 'spring' as const, stiffness: 300, damping: 30 },
  springGentle: { type: 'spring' as const, stiffness: 200, damping: 25 },
}
