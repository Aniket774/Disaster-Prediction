global index
import os
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

# Load df with states cleaned - skip if file doesn't exist since we have processed_data.csv
try:
    df=pd.read_parquet('../data/state_df.parquet')
except:
    df=None  # We'll use the existing processed_data.csv instead

def process_data_and_save_to_csv(df, output_file):
    # Remove duplicates based on year (fy_declared) and incident_type
    data=df.drop_duplicates(subset=['state', 'fy_declared', 'incident_type'])

    # Get 5 most common incident types
    common_incidents=data['incident_type'].value_counts().nlargest(5).index.tolist()

    # Create new rows for each state, year, and incident type, indicating if it occurred
    # Create dictionary to store the most common incident types for each state and year
    state_year_incidents={}

    # Iterate over each row in the dataset
    for index, row in data.iterrows():
        state=row['state']
        year=row['fy_declared']
        incident_type=row['incident_type']

        # Check if this incident type is one of the 5 most common
        if incident_type in common_incidents:
            # Check if we already have an entry for this state and year
            if (state, year) not in state_year_incidents:
                # If not, create a new entry with all incident types set to 0
                state_year_incidents[(state, year)]={incident: 0 for incident in common_incidents}

            # Set the occurred value to 1 for this incident type
            state_year_incidents[(state, year)][incident_type]=1

    # Create a new dataframe from the state_year_incidents dictionary
    new_data=[]
    for (state, year), incidents in state_year_incidents.items():
        for incident, occurred in incidents.items():
            new_data.append([state, year, incident, occurred])

    # Update dataset to the new format
    data=pd.DataFrame(new_data, columns=['state', 'fy_declared', 'incident_type', 'occurred'])

    # Save the processed data to a new CSV file
    data.to_csv(output_file, index=False)

# Check if processed file already exists, else run this (for performance)
input_file='us_disaster_declarations.csv'
output_file='processed_data.csv'

if not os.path.exists(output_file) and df is not None:
    process_data_and_save_to_csv(df, output_file)

print("Loading data...")
data=pd.read_csv(output_file)
common_incidents=data['incident_type'].unique()

print("Preparing features...")
# Separate features (state and fy_declared) and target variable (incident_type)
X=data[['state', 'fy_declared', 'incident_type']]
y=data['occurred']

print("Encoding categorical data...")
# Encode categorical data and independent variable
ct=ColumnTransformer(transformers=[('encoder', OneHotEncoder(sparse_output=False), [0, 2])],
                       remainder='passthrough')
X=np.array(ct.fit_transform(X))

print("Splitting data...")
# Train-test split
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test=train_test_split(X, y, test_size=0.25, random_state=42)

print("Scaling features...")
# Feature scaling
sc=StandardScaler()
X_train=sc.fit_transform(X_train)
X_test=sc.transform(X_test)

print("Training model... (this may take a minute)")
# Train model on the training set
classifier=SVC(kernel='rbf', random_state=42, probability=True)
classifier.fit(X_train, y_train)
print("Model training complete! Starting server...")

# Add model performance metrics
from sklearn.metrics import classification_report, accuracy_score
y_pred = classifier.predict(X_test)
model_accuracy = accuracy_score(y_test, y_pred)
print(f"Model Accuracy: {model_accuracy:.3f}")

# Store model metadata for API
model_metadata = {
    "accuracy": float(model_accuracy),
    "training_samples": len(X_train),
    "test_samples": len(X_test),
    "features": X_train.shape[1] if len(X_train.shape) > 1 else 1
}

def calculate_risk_confidence(probability):
    """Calculate confidence level based on probability"""
    if probability >= 80:
        return "Very High Confidence"
    elif probability >= 60:
        return "High Confidence"
    elif probability >= 40:
        return "Moderate Confidence"
    elif probability >= 20:
        return "Low Confidence"
    else:
        return "Very Low Confidence"

def get_risk_category(probability):
    """Categorize risk level"""
    if probability >= 70:
        return "Critical Risk"
    elif probability >= 50:
        return "High Risk"
    elif probability >= 30:
        return "Moderate Risk"
    elif probability >= 15:
        return "Low Risk"
    else:
        return "Minimal Risk"

def predict_by_year(input_year):
    states=[
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA',
    'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK',
    'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
    ]
    
    state_names={
        'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California',
        'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'FL': 'Florida', 'GA': 'Georgia',
        'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
        'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland', 'MA': 'Massachusetts',
        'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi', 'MO': 'Missouri', 'MT': 'Montana',
        'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico',
        'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
        'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota',
        'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington',
        'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming'
    }

    # Create all combinations at once for batch prediction (much faster)
    all_combinations = []
    for state in states:
        for incident in common_incidents:
            all_combinations.append({'state': state, 'fy_declared': input_year, 'incident_type': incident})
    
    # Batch process all predictions
    batch_input = pd.DataFrame(all_combinations)
    X_batch = np.array(ct.transform(batch_input))
    X_batch_scaled = sc.transform(X_batch)
    batch_probabilities = classifier.predict_proba(X_batch_scaled)
    
    # Organize results by state
    predictions = []
    idx = 0
    for state in states:
        state_predictions = {}
        state_predictions["state"] = state
        state_predictions["state_full"] = state_names[state]
        state_predictions["predictions"] = {}
        avg_pred_total = 0
        
        for incident in common_incidents:
            prediction_value = round(batch_probabilities[idx][1] * 100, 2)
            
            # Enhanced prediction with confidence and category
            state_predictions["predictions"][incident] = {
                "probability": prediction_value,
                "risk_category": get_risk_category(prediction_value),
                "confidence": calculate_risk_confidence(prediction_value)
            }
            avg_pred_total += prediction_value
            idx += 1
        
        # Calculate overall risk metrics
        avg_risk = round(avg_pred_total / len(common_incidents), 2)
        state_predictions["predictions"]["Overall"] = {
            "average_probability": avg_risk,
            "risk_category": get_risk_category(avg_risk),
            "confidence": calculate_risk_confidence(avg_risk)
        }
        
        # Add state-specific insights
        state_predictions["insights"] = {
            "highest_risk_disaster": max(
                [(incident, state_predictions["predictions"][incident]["probability"]) 
                 for incident in common_incidents], 
                key=lambda x: x[1]
            )[0],
            "risk_trend": "Increasing" if avg_risk > 40 else "Stable" if avg_risk > 20 else "Decreasing"
        }
        
        predictions.append(state_predictions)
    # Return predictions as Python object (Flask will handle JSON conversion)
    return predictions