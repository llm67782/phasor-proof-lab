---
name: parallel-rlc
description: Check synthetic parallel RLC admittance and branch currents.
---
# RLC_PARALLEL_RULE — 并联导纳
Y=1/R + 1/(jωL) + jωC = 1/R+j(ωC−1/(ωL)). Z=1/Y. For each branch, I=VY; sum complex branch currents, not magnitudes. Positive imaginary admittance means source current leads. For a passive finite positive R, L, C and positive f, R anchors real admittance above zero.
并联电路导纳相加，电流按复数求和。不可直接相加电流的幅值。
