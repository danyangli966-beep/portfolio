// Step1/Step2 use σ = 3 µs. The opening artwork uses a different experiment.
const samplesPerUs = 20;
const sigmaPts = 3 * samplesPerUs;
const bell = delta => Math.exp(-.5 * (delta / sigmaPts) ** 2);
const pulse = Float64Array.from({length:601}, (_, i) => bell(i - 300));
const energy = pulse.reduce((sum, x) => sum + x*x, 0);

function expandSignal(chunks) {
  const a = new Float64Array(experiment.noise.length);
  for (const [start, values] of chunks) a.set(values, start);
  return a;
}

function correlate(input) {
  const output = new Float64Array(input.length);
  const padded = new Float64Array(input.length + 600);
  padded.set(input, 300);
  for (let i=0; i<input.length; i++) {
    let sum = 0;
    for (let j=0; j<pulse.length; j++) sum += padded[i+j] * pulse[j];
    output[i] = sum / energy;
  }
  return output;
}

// Detection receives only the correlation, a noise estimate and an optional
// independent reference. Ground truth is reserved for scoring and display.
function extractPeak(mf, noiseLevel, prior) {
  const radius = 12 * samplesPerUs;
  const left = prior === null ? 300 : prior - radius;
  const right = prior === null ? mf.length - 301 : prior + radius;
  let best = left;
  for (let i=left+1; i<=right; i++) if (mf[i] > mf[best]) best = i;
  const threshold = 4.5 * noiseLevel / Math.sqrt(energy);
  if (mf[best] < threshold) return null;
  const single = {index:best, height:mf[best], split:false};
  if (prior === null) return single;

  // Local two-pulse least squares. The overlap is the Gaussian autocorrelation.
  // Only split when the residual gain exceeds the noise penalty.
  let fit = single;
  let score = mf[best]**2 + threshold**2;
  for (let gap=40; gap<=2*radius; gap+=2) {
    const r = Math.exp(-.25*(gap/sigmaPts)**2);
    for (let a=left; a+gap<=right; a+=2) {
      const b = a+gap;
      const h1 = (mf[a]-r*mf[b]) / (1-r*r);
      const h2 = mf[b]-r*h1;
      if (Math.min(h1,h2) < threshold) continue;
      const gain = h1*mf[a]+h2*mf[b];
      if (gain <= score) continue;
      score = gain;
      const first = Math.abs(a-prior) <= Math.abs(b-prior);
      fit = {index:first?a:b, height:first?h1:h2, split:true};
    }
  }
  return fit;
}

const trueWave = expandSignal(experiment.target);
function runTrial(mode, db, assisted) {
  const interference = expandSignal(experiment.decoys[mode]);
  const scale = 10**((10-db)/20);
  const raw = trueWave.map((v,i) => v + interference[i] + experiment.noise[i]*scale);
  const mf = correlate(raw);
  const peak = extractPeak(mf,10**(-db/20),assisted ? experiment.prior : null);
  const extracted = new Float64Array(raw.length);
  if (peak) {
    for (let i=-300; i<=300; i++) extracted[peak.index+i] = peak.height*pulse[i+300];
  }
  return {raw, mf, peak, extracted, interference};
}
