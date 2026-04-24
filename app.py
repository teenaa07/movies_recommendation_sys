from flask import Flask, render_template, request, jsonify
import pickle
import pandas as pd
import os

app = Flask(__name__)

movies_df = None
similarity = None


# 🔧 Load or build model
def load_model():
    global movies_df, similarity

    try:
        # Auto-build if missing
        if not os.path.exists('model/movies.pkl') or not os.path.exists('model/similarity.pkl'):
            print("Model not found. Building model...")
            import build_model  # runs your script

        movies_df = pickle.load(open('model/movies.pkl', 'rb'))
        similarity = pickle.load(open('model/similarity.pkl', 'rb'))

        print("✅ Model loaded successfully")

    except Exception as e:
        print(f"❌ Error loading model: {e}")


# Load at startup
load_model()


@app.route('/')
def home():
    return render_template('index.html')


# 🎬 Get initial movies
@app.route('/api/movies', methods=['GET'])
def get_movies():
    if movies_df is None:
        return jsonify({"error": "Model not loaded"}), 500

    top_movies = movies_df.head(50).fillna('').to_dict('records')
    return jsonify(top_movies)


# 🔍 Search movies
@app.route('/api/search', methods=['GET'])
def search_movies():
    if movies_df is None:
        return jsonify({"error": "Model not loaded"}), 500

    query = request.args.get('query', '').lower()

    if not query:
        return jsonify([])

    results = movies_df[
        movies_df['Movie_Title'].str.lower().str.contains(query, na=False)
    ]

    return jsonify(results.head(20).fillna('').to_dict('records'))


# 🎯 Recommend movies
@app.route('/api/recommend', methods=['GET'])
def recommend():
    if movies_df is None or similarity is None:
        return jsonify({"error": "Model not loaded"}), 500

    movie_title = request.args.get('movie', '').lower()

    if not movie_title:
        return jsonify({"error": "No movie provided"}), 400

    # Case-insensitive match
    matches = movies_df[
        movies_df['Movie_Title'].str.lower() == movie_title
    ]

    if matches.empty:
        return jsonify({"error": "Movie not found"}), 404

    movie_idx = matches.index[0]

    try:
        # 🔥 Case 1: similarity is full matrix
        if isinstance(similarity[0][0], (float, int)):
            distances = similarity[movie_idx]
            movies_list = sorted(
                list(enumerate(distances)),
                reverse=True,
                key=lambda x: x[1]
            )[1:16]

            indices = [i[0] for i in movies_list]

        # ⚡ Case 2: similarity is top-K indices
        else:
            indices = similarity[movie_idx][1:16]

        recommended_movies = []
        for idx in indices:
            movie_data = movies_df.iloc[idx].fillna('').to_dict()
            recommended_movies.append(movie_data)

        return jsonify(recommended_movies)

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# 🚀 Run app
import os

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port)