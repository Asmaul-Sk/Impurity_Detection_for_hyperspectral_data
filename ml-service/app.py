from flask import Flask, request, jsonify
from flask_cors import CORS
import traceback
import io
import csv

from analyzer import analyze

app = Flask(__name__)
CORS(app)

PORT = 5001


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "service": "impurity-ml",
        "port": PORT
    })


@app.route("/analyze", methods=["POST"])
def analyze_json():
    try:
        body = request.get_json(force=True)

        if not body or "data" not in body:
            return jsonify({"error": "Request body must contain 'data'."}), 400

        result = analyze(body["data"])

        return jsonify({
            "success": True,
            "result": result
        }), 200

    except ValueError as e:
        return jsonify({"error": str(e)}), 422

    except Exception:
        return jsonify({
            "error": "Internal analysis error.",
            "trace": traceback.format_exc()
        }), 500


@app.route("/analyze/csv", methods=["POST"])
def analyze_csv():
    try:
        body = request.get_json(force=True)

        if not body or "csvText" not in body:
            return jsonify({
                "error": "Request body must contain 'csvText'."
            }), 400

        csv_text = body["csvText"].strip()

        if not csv_text:
            return jsonify({"error": "CSV is empty."}), 400

        delimiter = ";" if ";" in csv_text.splitlines()[0] else ","

        reader = csv.DictReader(
            io.StringIO(csv_text),
            delimiter=delimiter
        )

        headers = [
            h.strip().replace('"', '').replace("'", "")
            for h in (reader.fieldnames or [])
        ]

        required = [
            "sampleWavelength",
            "sampleIntensity",
            "pureWavelength",
            "pureIntensity"
        ]

        if not all(col in headers for col in required):
            return jsonify({
                "error": "CSV must contain: sampleWavelength, sampleIntensity, pureWavelength, pureIntensity"
            }), 422

        sample_wavelength = []
        sample_intensity = []
        pure_wavelength = []
        pure_intensity = []

        for row in reader:
            try:
                sample_wavelength.append(
                    float(row["sampleWavelength"])
                )
                sample_intensity.append(
                    float(row["sampleIntensity"])
                )
                pure_wavelength.append(
                    float(row["pureWavelength"])
                )
                pure_intensity.append(
                    float(row["pureIntensity"])
                )
            except (ValueError, TypeError):
                continue

        if len(sample_wavelength) < 2:
            return jsonify({
                "error": "Not enough sample data."
            }), 422

        if len(pure_wavelength) < 2:
            return jsonify({
                "error": "Not enough pure reference data."
            }), 422

        data = {
            "sampleWavelength": sample_wavelength,
            "sampleIntensity": sample_intensity,
            "pureWavelength": pure_wavelength,
            "pureIntensity": pure_intensity
        }

        result = analyze(data)

        return jsonify({
            "success": True,
            "result": result
        }), 200

    except Exception:
        return jsonify({
            "error": "Internal analysis error.",
            "trace": traceback.format_exc()
        }), 500


if __name__ == "__main__":
    print(f"Impurity ML Service starting on http://localhost:{PORT}")
    print("GET  /health")
    print("POST /analyze")
    print("POST /analyze/csv")

    app.run(
        host="0.0.0.0",
        port=PORT,
        debug=False
    )