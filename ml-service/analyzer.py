import numpy as np
from scipy.signal import find_peaks, savgol_filter

try:
    from sklearn.ensemble import IsolationForest
    from sklearn.neighbors import LocalOutlierFactor

    _SKLEARN = True
except Exception:  # scikit-learn not installed
    _SKLEARN = False

# ----------------------------------------------------------------------
# Tunable settings. All spectra are SNV-normalised first, so the
# "difference" thresholds are in units of the spectrum's own std and do
# NOT depend on how many data points the instrument produces.
# Calibrate these on your own data before trusting the numbers.
# ----------------------------------------------------------------------
MIN_POINTS = 5
SMOOTH_WINDOW = 11          # Savitzky-Golay window (odd)
SMOOTH_POLY = 2
NED_FULL_SCALE = 0.15       # NED at which deviation index reaches 100
MEAN_DIFF_FULL_SCALE = 0.30 # mean |difference| (std units) for index 100
PEAK_MIN_HEIGHT = 0.15      # minimum peak height (std units)
SEVERITY_CRITICAL = 1.0
SEVERITY_HIGH = 0.6
SEVERITY_MEDIUM = 0.3


# ----------------------------------------------------------------------
# Basic maths helpers
# ----------------------------------------------------------------------
def vector_normalize(values):
    values = np.asarray(values, dtype=float)
    norm = np.linalg.norm(values)

    if norm == 0:
        return np.zeros_like(values)

    return values / norm


def calculate_ned(sample, pure):
    """Normalised Euclidean distance between unit vectors, range 0..1."""
    sample = vector_normalize(sample)
    pure = vector_normalize(pure)

    return float(np.linalg.norm(sample - pure) / 2.0)


def snv(values):
    """Standard Normal Variate: removes offset and scale differences."""
    values = np.asarray(values, dtype=float)
    std = values.std()

    if std == 0:
        return np.zeros_like(values)

    return (values - values.mean()) / std


def _smooth(values):
    """Light Savitzky-Golay smoothing whose window scales with the number
    of points. Coarse spectra (< ~100 points) are left unsmoothed so that
    sharp, real features are not blurred away."""
    n = len(values)
    window = min(SMOOTH_WINDOW, n // 20)

    if window % 2 == 0:
        window -= 1

    if window <= SMOOTH_POLY:
        return values

    return savgol_filter(values, window, SMOOTH_POLY)


def _estimate_noise(values):
    """Robust noise estimate from second differences (works with or
    without smoothing). Returns a value in the same units as `values`."""
    if len(values) < 3:
        return 0.0

    d2 = values[2:] - 2 * values[1:-1] + values[:-2]
    mad = np.median(np.abs(d2 - np.median(d2)))

    return 1.4826 * float(mad) / np.sqrt(6.0)


# ----------------------------------------------------------------------
# Input handling
# ----------------------------------------------------------------------
def _clean_spectrum(wavelength, intensity, name):
    wl = np.asarray(wavelength, dtype=float).ravel()
    it = np.asarray(intensity, dtype=float).ravel()

    if wl.shape != it.shape:
        raise ValueError(
            f"{name}: wavelength and intensity must have the same length."
        )

    mask = np.isfinite(wl) & np.isfinite(it)
    wl, it = wl[mask], it[mask]

    if len(wl) < MIN_POINTS:
        raise ValueError(
            f"{name}: at least {MIN_POINTS} valid data points are required."
        )

    order = np.argsort(wl)
    wl, it = wl[order], it[order]

    wl, unique_idx = np.unique(wl, return_index=True)
    return wl, it[unique_idx]


def _parse_spectrum(obj, name):
    """Accepts a list of {wavelength, intensity} or a dict of two arrays."""
    if isinstance(obj, list):
        try:
            wl = [x["wavelength"] for x in obj]
            it = [x["intensity"] for x in obj]
        except (KeyError, TypeError):
            raise ValueError(
                f"{name}: each item needs 'wavelength' and 'intensity'."
            )
        return wl, it

    if isinstance(obj, dict) and "wavelength" in obj and "intensity" in obj:
        return obj["wavelength"], obj["intensity"]

    raise ValueError(f"{name}: invalid spectral data format.")


# ----------------------------------------------------------------------
# Main analysis
# ----------------------------------------------------------------------
def analyze(data, reference_data=None, model=None):
    # ---- 1. read sample and reference --------------------------------
    if isinstance(data, dict) and "sampleWavelength" in data:
        sample_raw = (data["sampleWavelength"], data["sampleIntensity"])

        if "pureWavelength" in data and "pureIntensity" in data:
            pure_raw = (data["pureWavelength"], data["pureIntensity"])
        elif reference_data is not None:
            pure_raw = _parse_spectrum(reference_data, "reference")
        else:
            raise ValueError("A pure reference spectrum is required.")

    elif isinstance(data, (list, dict)):
        sample_raw = _parse_spectrum(data, "sample")

        if reference_data is None:
            raise ValueError(
                "A pure reference spectrum is required (reference_data)."
            )
        pure_raw = _parse_spectrum(reference_data, "reference")

    else:
        raise ValueError("Invalid spectral data format.")

    sample_wavelength, sample_intensity = _clean_spectrum(
        *sample_raw, "sample"
    )
    pure_wavelength, pure_intensity = _clean_spectrum(*pure_raw, "reference")

    # ---- 2. compare only where both spectra have data -----------------
    low = max(sample_wavelength.min(), pure_wavelength.min())
    high = min(sample_wavelength.max(), pure_wavelength.max())
    overlap = (sample_wavelength >= low) & (sample_wavelength <= high)

    sample_wavelength = sample_wavelength[overlap]
    sample_intensity = sample_intensity[overlap]

    if len(sample_wavelength) < MIN_POINTS:
        raise ValueError(
            "Sample and reference wavelength ranges barely overlap."
        )

    pure_interpolated = np.interp(
        sample_wavelength, pure_wavelength, pure_intensity
    )

    # ---- 3. preprocessing: smoothing + SNV ----------------------------
    sample_smooth = _smooth(sample_intensity)
    pure_smooth = _smooth(pure_interpolated)

    sample_vector = snv(sample_smooth)
    pure_vector = snv(pure_smooth)

    # noise level (in SNV units) from the raw sample's second differences
    noise_sigma = max(_estimate_noise(snv(sample_intensity)), 0.005)

    # ---- 4. similarity metrics -----------------------------------------
    ned_score = calculate_ned(sample_vector, pure_vector)

    difference = np.abs(sample_vector - pure_vector)
    mean_difference = float(np.mean(difference))
    max_difference = float(np.max(difference))

    correlation = float(np.mean(sample_vector * pure_vector))
    spectral_similarity = round(max(0.0, min(100.0, correlation * 100)), 2)

    # ---- 5. impurity percentage ---------------------------------------
    if model is not None:
        predicted = np.asarray(
            model.predict(sample_vector.reshape(1, -1)), dtype=float
        ).ravel()[0]
        impurity_percentage = int(round(min(100.0, max(0.0, predicted))))
        impurity_method = "calibrated_model"
    else:
        impurity_from_ned = min(100.0, (ned_score / NED_FULL_SCALE) * 100)
        impurity_from_difference = min(
            100.0, (mean_difference / MEAN_DIFF_FULL_SCALE) * 100
        )
        impurity_percentage = int(
            round(0.75 * impurity_from_ned + 0.25 * impurity_from_difference)
        )
        impurity_percentage = min(100, max(0, impurity_percentage))
        impurity_method = "heuristic_deviation_index"

    purity_percentage = 100 - impurity_percentage
    quality_score = purity_percentage

    if quality_score >= 90:
        quality_label = "Excellent"
    elif quality_score >= 75:
        quality_label = "Good"
    elif quality_score >= 50:
        quality_label = "Moderate"
    else:
        quality_label = "Poor"

    # ---- 6. locate wavelengths that differ most -----------------------
    threshold = max(
        PEAK_MIN_HEIGHT,
        mean_difference + 1.5 * float(np.std(difference)),
        3 * noise_sigma,
    )

    peaks, _ = find_peaks(
        difference,
        height=threshold,
        distance=max(1, len(difference) // 30),
    )

    # ---- 7. optional anomaly models (only if scikit-learn exists) ------
    if_flags = np.zeros(len(difference), dtype=bool)
    lof_flags = np.zeros(len(difference), dtype=bool)
    anomaly_models_used = False

    if _SKLEARN and len(difference) >= MIN_POINTS:
        features = np.column_stack([difference, np.gradient(difference)])

        if_labels = IsolationForest(
            n_estimators=100, contamination="auto", random_state=0
        ).fit_predict(features)

        lof_labels = LocalOutlierFactor(
            n_neighbors=min(20, len(difference) - 1)
        ).fit_predict(features)

        if_flags = if_labels == -1
        lof_flags = lof_labels == -1
        anomaly_models_used = True

    if anomaly_models_used:
        confirmed = int(sum(1 for p in peaks if if_flags[p] or lof_flags[p]))
    else:
        confirmed = int(len(peaks))

    # ---- 8. per-wavelength findings -----------------------------------
    detected_impurities = []

    for peak in peaks:
        diff_value = float(difference[peak])

        if diff_value >= SEVERITY_CRITICAL:
            severity = "Critical"
        elif diff_value >= SEVERITY_HIGH:
            severity = "High"
        elif diff_value >= SEVERITY_MEDIUM:
            severity = "Medium"
        else:
            severity = "Low"

        # heuristic: how far the peak stands above the noise level
        z_score = diff_value / noise_sigma
        confidence = int(round(70 + 29 * (1 - np.exp(-z_score / 5))))

        detected_impurities.append({
            "wavelength": round(float(sample_wavelength[peak]), 2),
            "difference": round(diff_value, 4),
            "severity": severity,
            "confidence": confidence,
            "message": (
                f"Spectral Difference @ "
                f"{sample_wavelength[peak]:.1f} nm"
            ),
        })

    # ---- 9. overall confidence ----------------------------------------
    # Heuristic (not a probability): rises as the sample deviation becomes
    # clearer relative to measurement noise.
    snr = mean_difference / noise_sigma
    confidence_score = int(round(min(99, 50 + 49 * (1 - np.exp(-snr / 5)))))

    # ---- 10. recommendations ------------------------------------------
    recommendations = []

    if impurity_percentage >= 60:
        recommendations.append(
            "High spectral deviation detected. Sample requires further investigation."
        )
        recommendations.append(
            "Compare detected wavelengths with known impurity reference spectra."
        )
    elif impurity_percentage >= 30:
        recommendations.append(
            "Moderate spectral deviation detected. Further analysis is recommended."
        )
    elif impurity_percentage >= 10:
        recommendations.append(
            "Minor spectral differences detected. Sample should be reviewed."
        )
    else:
        recommendations.append(
            "Sample spectrum is close to the pure reference spectrum."
        )

    if impurity_method == "heuristic_deviation_index":
        recommendations.append(
            "Impurity value is a deviation index, not a calibrated concentration."
        )

    # ---- 11. result (same keys the frontend already uses) -------------
    return {
        "wavelengthData": sample_wavelength.tolist(),
        "intensityData": sample_intensity.tolist(),

        "qualityScore": quality_score,
        "qualityLabel": quality_label,

        "purityPercentage": purity_percentage,
        "impurityPercentage": impurity_percentage,

        "confidenceScore": confidence_score,

        "detectedImpurities": detected_impurities,

        "recommendations": recommendations,

        "mlMetrics": {
            "totalDataPoints": int(len(sample_wavelength)),
            "peaksDetected": int(len(peaks)),
            "ifAnomalies": int(if_flags.sum()),
            "lofAnomalies": int(lof_flags.sum()),
            "confirmedAnomalies": confirmed,

            "meanIntensity": round(float(np.mean(sample_intensity)), 4),
            "stdIntensity": round(float(np.std(sample_intensity)), 4),

            "nedScore": round(float(ned_score), 4),
            "spectralSimilarity": spectral_similarity,

            "meanSpectralDifference": round(mean_difference, 4),
            "maxSpectralDifference": round(max_difference, 4),

            "referenceUsed": True,
        },

        # extra keys (safe to ignore in the frontend)
        "differenceData": [round(float(x), 5) for x in difference],
        "impurityMethod": impurity_method,
        "anomalyModelsUsed": anomaly_models_used,
    }