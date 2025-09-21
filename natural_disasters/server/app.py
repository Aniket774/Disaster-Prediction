import datetime
import logging
import time
from flask import Flask, request, jsonify
from model import predict_by_year, model_metadata
from flask_cors import CORS
from waitress import serve

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Request counter for monitoring
request_count = 0
start_time = time.time()

app = Flask(__name__)
CORS(app)

def is_valid_year(year):
    current_year = datetime.datetime.now().year
    try:
        year = int(year)
        if current_year <= year <= current_year + 50:
            return True
    except ValueError:
        pass
    return False

@app.route('/', methods=['GET'])
def index():
    return {
        "name": "Advanced Disaster Risk Analytics API",
        "version": "2.0",
        "description": "ML-powered natural disaster prediction system",
        "author": "Your Name",
        "endpoints": {
            "/api/v2/predictions": "Get disaster predictions by year",
            "/api/v2/health": "API health check",
            "/api/v2/model-info": "Model metadata and performance"
        }
    }

@app.route('/api/v2/health', methods=['GET'])
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.datetime.now().isoformat(),
        "model_loaded": True,
        "data_points": len(data) if 'data' in globals() else 0
    }

@app.route('/api/v2/model-info', methods=['GET'])
def model_info():
    return {
        "model_type": "Support Vector Machine (RBF Kernel)",
        "training_data_period": "1953-2023",
        "data_source": "FEMA Disaster Declarations",
        "features": ["state", "year", "disaster_type"],
        "supported_disasters": ["Severe Storm", "Hurricane", "Flood", "Fire", "Tornado"],
        "accuracy_note": "Educational model - not for operational use"
    }

@app.route('/api/v2/predictions', methods=['GET'])
def get_predictions():
    global request_count
    request_count += 1
    start_request_time = time.time()
    
    logger.info(f"Prediction request #{request_count} received for IP: {request.remote_addr}")
    
    try:
        # Enhanced input validation
        year = request.args.get('year', type=int)
        disaster_type = request.args.get('type', default='all')
        confidence_level = request.args.get('confidence', default='standard')
        
        # Validation
        if year is None:
            return jsonify({
                'error': 'Missing required parameter',
                'message': 'Year parameter is required',
                'example': '/api/v2/predictions?year=2025'
            }), 400
            
        current_year = datetime.datetime.now().year
        if year < current_year or year > current_year + 100:
            return jsonify({
                'error': 'Invalid year range',
                'message': f'Year must be between {current_year} and {current_year + 100}',
                'provided': year
            }), 400
        
        # Generate predictions with metadata
        predictions = predict_by_year(year)
        logger.info(f"Generated {len(predictions)} state predictions for year {year}")
        
        # Calculate processing time
        processing_time = round((time.time() - start_request_time) * 1000, 2)
        
        # Add response metadata with performance metrics
        response_data = {
            "predictions": predictions,
            "metadata": {
                "prediction_year": year,
                "generated_at": datetime.datetime.now().isoformat(),
                "model_version": "2.0",
                "confidence_level": confidence_level,
                "total_states": 50,
                "processing_time_ms": processing_time,
                "request_id": request_count,
                "model_accuracy": model_metadata.get("accuracy", "N/A"),
                "disclaimer": "Predictions are for educational purposes only"
            }
        }
        
        logger.info(f"Request #{request_count} completed in {processing_time}ms")
        return jsonify(response_data), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': 'An error occurred while generating predictions',
            'timestamp': datetime.datetime.now().isoformat()
        }), 500

if __name__ == "__main__":
    serve(app, host="0.0.0.0", port=5000)