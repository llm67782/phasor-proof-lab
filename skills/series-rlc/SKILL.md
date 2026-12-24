---
name: series-rlc
description: Check synthetic series RLC impedance in sinusoidal steady state.
---
# RLC_SERIES_RULE — 串联阻抗
With cosine-reference RMS phasors and exp(+jωt), ω = 2πf, Z_R = R, Z_L = jωL, Z_C = −j/(ωC). Add impedances in series: Z = R+j(ωL−1/(ωC)). I=V/Z. Positive imaginary impedance means current lags voltage, negative means current leads. This is an ideal linear steady-state model; not a measurement or a transient model.
采用余弦参考及有效值相量，串联阻抗相加。频率 f 以 Hz 输入，角频率 ω=2πf。电感虚部正、电容虚部负。
