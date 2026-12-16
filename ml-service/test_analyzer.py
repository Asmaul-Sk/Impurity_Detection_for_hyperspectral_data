import pandas as pd
from analyzer import analyze

df = pd.read_csv("data_high_impurity.csv")

data = {
    "sampleWavelength": df["sampleWavelength"].tolist(),
    "sampleIntensity": df["sampleIntensity"].tolist(),
    "pureWavelength": df["pureWavelength"].tolist(),
    "pureIntensity": df["pureIntensity"].tolist()
}

result = analyze(data)

print("\nNED:", result["mlMetrics"]["nedScore"])
print("Similarity:", result["mlMetrics"]["spectralSimilarity"])
print("Quality:", result["qualityScore"])
print("Purity:", result["purityPercentage"])
print("Impurity:", result["impurityPercentage"])
print("Detected:", len(result["detectedImpurities"]))

print("\nImpurity locations:")

for x in result["detectedImpurities"]:
    print(x)