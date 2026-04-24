<<<<<<< HEAD
# Netflex: AI Movie Recommendation System
A full-stack, content-based movie recommendation system built with Python, Flask, Scikit-learn, HTML, CSS, and vanilla JavaScript. Features a deep Netflix-inspired UI design.

## Features
- **AI-Powered Recommendations:** Analyzes genre, keywords, cast, and director attributes using TF-IDF and Cosine Similarity to find similar movies.
- **Dynamic Frontend:** Direct integration with the TMDB API to show rich movie posters, backdrops, and YouTube trailers on hover and click!
- **Search System:** Search for any movie dynamically.
- **My List:** Add movies you want to watch to "My List", securely stored in your browser's local storage.
- **Fully Responsive UI:** A premium visually stunning aesthetic following modern styling practices. No bulky frameworks were used (Tailwind etc.).

## Setup Instructions

1. **Prerequisites**
   Ensure you have Python 3 installed. You can check via `python --version`.

2. **Install Dependencies**
   It's recommended to build this inside a virtual environment (optional). Run the following to install all necessary Python packages:
   ```bash
   pip install -r requirements.txt
   ```

3. **Build the Machine Learning Model Fast-Load Memory**
   We need to download the dataset and pre-calculate the similarity matrix so that the backend evaluates recommendations extremely fast:
   ```bash
   python build_model.py
   ```
   *(This script will download a 4700+ movies dataset, process it using NLP techniques, generate similarity distances, and output `.pkl` matrices directly in the `/model` directory. It may take 10-30 seconds.)*

4. **Start the Flask Backend Server**
   Run the application server:
   ```bash
   python app.py
   ```

5. **Initialize**
   Navigate to `http://127.0.0.1:5000/` in your web browser. 
   
Enjoy exploring intelligently categorized movies seamlessly!
=======
# movies_recommendation_sys
>>>>>>> 4d1dc47ad931515278691b90d7c7c36fe528b743
