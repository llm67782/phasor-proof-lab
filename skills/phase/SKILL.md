---
name: phase
description: Phase conventions and numerical comparison.
---
# RLC_PHASE_RULE — 相位
With exp(+jωt), inductive impedance has positive imaginary part and capacitive impedance negative. Compute phase with atan2(imaginary,real), not atan(imaginary/real). A zero-current phasor has no meaningful phase; do not report a phase angle for it. Compare angles modulo 360 degrees.
相位用 atan2；零相量无有意义相位。应按360度周期比较角度。
