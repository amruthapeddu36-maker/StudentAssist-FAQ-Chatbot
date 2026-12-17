
from flask import Flask, render_template, request, jsonify
import json
import os
import re

from nltk.stem import PorterStemmer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = Flask(__name__)

# Load FAQ data
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

with open(os.path.join(BASE_DIR, "faqs.json"), "r", encoding="utf-8") as file:
    faqs = json.load(file)

# NLP preprocessing
stemmer = PorterStemmer()

stop_words = {
    "is", "am", "are", "the", "a", "an", "and",
    "or", "to", "of", "in", "on", "for", "with",
    "what", "how", "when", "where", "can", "could",
    "do", "does", "i", "me", "my", "you", "your",
    "please", "tell", "about", "it", "this", "that"
}

def preprocess(text):
    # Convert text to lowercase
    text = text.lower()

    # Extract words
    words = re.findall(r"[a-z0-9]+", text)

    # Remove stop words and stem words
    processed_words = [
        stemmer.stem(word)
        for word in words
        if word not in stop_words
    ]

    return processed_words


# Prepare FAQ questions and variations
faq_documents = []
faq_mapping = []

for index, faq in enumerate(faqs):

    questions = [faq["question"]] + faq.get("variations", [])

    for question in questions:
        faq_documents.append(question)
        faq_mapping.append(index)


# Create TF-IDF model
vectorizer = TfidfVectorizer(
    tokenizer=preprocess,
    token_pattern=None,
    lowercase=False,
    ngram_range=(1, 2)
)

faq_vectors = vectorizer.fit_transform(faq_documents)


# Find the best matching FAQ
def find_answer(user_question):

    processed_question = preprocess(user_question)

    if not processed_question:
        return {
            "answer": "Please enter a meaningful question.",
            "matched_question": "",
            "confidence": 0
        }

    user_vector = vectorizer.transform([user_question])

    similarities = cosine_similarity(
        user_vector,
        faq_vectors
    ).flatten()
   
    best_match_index = similarities.argmax()

    best_score = similarities[best_match_index]

    faq_index = faq_mapping[best_match_index]

    best_faq = faqs[faq_index]

    # Minimum similarity threshold
    if best_score < 0.15:

        return {
            "answer": "Sorry, I couldn't find a matching FAQ. Please try asking in a different way.",
            "matched_question": "",
            "confidence": round(float(best_score) * 100, 2)
        }

    return {
        "answer": best_faq["answer"],
        "matched_question": best_faq["question"],
        "confidence": round(float(best_score) * 100, 2)
    }


# Home page
@app.route("/")
def home():
    return render_template("index.html")


# Chatbot API
@app.route("/api/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True) or {}

    user_question = data.get("message", "").strip()

    if not user_question:
        return jsonify({
            "answer": "Please type a question first."
        }), 400

    result = find_answer(user_question)

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True)
