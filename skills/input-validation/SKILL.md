---
name: input-validation
description: Reject malformed or ambiguous ideal RLC inputs.
---
# RLC_INPUT_RULE — 输入约束
Require finite numeric R_ohm, L_henry, C_farad, frequency_hz, voltage_rms and phase_deg. R,L,C,f must be strictly positive; voltage magnitude must be nonnegative. No silent unit conversion or assumed phase. Reject absent, extra, string-valued, non-finite, or non-positive required values and unrepresentable computed results. These examples use ideal passive networks, not real hardware design or safety limits.
仅接受明确单位、有限数字与严格正值 R/L/C/f。电压幅值非负，异常值拒绝，不猜测单位。
