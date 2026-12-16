export const analyzeSpectralData = (data) => {
  // Validate data
  if (!data || data.length === 0) {
    throw new Error('No spectral data provided');
  }

  const detectedImpurities = [];
  let purityScore = 100;
  let qualityScore = 100;
  let confidenceScore = 95;

  // Mock analysis logic: 
  // Loop through data points, if intensity > 0.8 it's an anomaly/impurity peak
  data.forEach(point => {
    const intensity = parseFloat(point.intensity);
    const wavelength = parseFloat(point.wavelength);

    if (intensity > 0.8) {
      detectedImpurities.push({
        name: `High intensity anomaly at ${wavelength}nm`,
        wavelengthStart: wavelength - 5,
        wavelengthEnd: wavelength + 5,
        confidence: Math.round(Math.random() * 20 + 75), // 75-95%
        severity: intensity > 0.9 ? 'Critical' : 'Medium'
      });
      purityScore -= 2;
      qualityScore -= 3;
    }
  });

  // Ensure scores don't drop below 0
  purityScore = Math.max(0, purityScore);
  qualityScore = Math.max(0, qualityScore);
  
  const impurityPercentage = 100 - purityScore;

  const recommendations = [];
  if (qualityScore > 80) {
    recommendations.push("Sample quality is excellent.");
  } else if (qualityScore > 50) {
    recommendations.push("Sample quality is acceptable, but some impurities detected.");
    recommendations.push("Further laboratory verification is recommended.");
  } else {
    recommendations.push("Sample quality is critical. High levels of impurities detected.");
    recommendations.push("Reject sample or perform deep chemical analysis.");
  }

  return {
    qualityScore,
    purityPercentage: purityScore,
    impurityPercentage,
    confidenceScore,
    detectedImpurities,
    recommendations
  };
};
