from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle

app = Flask(__name__)
CORS(app)  # Allow frontend to communicate with backend

# Load model and vectorizer
with open('model/fake_vs_real_news_model.pkl', 'rb') as f:
    model = pickle.load(f)

with open('model/tfidf_vectorizer.pkl', 'rb') as f:
    vectorizer = pickle.load(f)

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True) or {}
    text = data.get('text', '')
    if not text:
        return jsonify({'error': 'No text provided'}), 400

    vec = vectorizer.transform([text])
    prediction = model.predict(vec)[0]

    # Convert the prediction to a string (Fake or Real)
    prediction_label = 'Real' if prediction == 1 else 'Fake'
    
    return jsonify({'prediction': prediction_label})

if __name__ == '__main__':
    app.run(debug=False)
