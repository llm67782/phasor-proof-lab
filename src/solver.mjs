const keys=['R_ohm','L_henry','C_farad','frequency_hz','voltage_rms','phase_deg'];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
export const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
export const inv=a=>{const d=a[0]**2+a[1]**2;if(!Number.isFinite(d)||d===0)throw Error('Unrepresentable reciprocal');return [a[0]/d,-a[1]/d]};
export const angle=a=>Math.hypot(...a)===0?null:Math.atan2(a[1],a[0])*180/Math.PI;
const sum=a=>a.reduce(add,[0,0]);
const finite=a=>Array.isArray(a)?a.every(finite):typeof a==='number'?Number.isFinite(a):a===null;
export function validate(x){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||!keys.every(k=>Object.hasOwn(x,k)&&typeof x[k]==='number'&&Number.isFinite(x[k])))throw Error('Require exactly six explicit finite SI numeric fields');for(const k of keys.slice(0,4))if(x[k]<=0)throw Error(k+' must be positive');if(x.voltage_rms<0)throw Error('voltage_rms must be nonnegative');return x;}
export function solve(topology,input){const x=validate(input);const w=2*Math.PI*x.frequency_hz;const theta=x.phase_deg*Math.PI/180;const V=[x.voltage_rms*Math.cos(theta),x.voltage_rms*Math.sin(theta)];const z=[[x.R_ohm,0],[0,w*x.L_henry],[0,-1/(w*x.C_farad)]];let Z,I,branches,residual;
if(topology==='series'){Z=sum(z);I=mul(V,inv(Z));branches=z.map(b=>mul(I,b));residual=add(sum(branches),V.map(n=>-n));}
else if(topology==='parallel'){const y=z.map(inv);const Y=sum(y);Z=inv(Y);branches=y.map(b=>mul(V,b));I=mul(V,Y);residual=add(sum(branches),I.map(n=>-n));}
else throw Error('Unknown topology');const power=mul(V,[I[0],-I[1]]);const out={topology,omega:w,voltage:V,impedance:Z,current:I,current_phase_deg:angle(I),branch_quantity:topology==='series'?'voltage':'current',branches,residual,complex_power_W_var:power};if(![w,V,Z,I,branches,residual,power,out.current_phase_deg].every(finite)||w<=0||Math.hypot(...Z)===0)throw Error('Unrepresentable result');return out;}
