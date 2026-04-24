import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pickle
import os

print("Downloading dataset...")
# Using a publicly available medium-sized movie dataset (approx 4760 movies)
url = 'https://raw.githubusercontent.com/YBI-Foundation/Dataset/main/Movies%20Recommendation.csv'
df = pd.read_csv(url)

print("Preprocessing data...")
# We will use Genre, Keywords, Tagline, Cast, Director for content-based filtering
features = ['Movie_Genre', 'Movie_Keywords', 'Movie_Tagline', 'Movie_Cast', 'Movie_Director']

# Fill NA values with empty string
for feature in features:
    df[feature] = df[feature].fillna('')

# Combine all selected features into a single string for each movie
def combine_features(row):
    return row['Movie_Genre'] + ' ' + row['Movie_Keywords'] + ' ' + row['Movie_Tagline'] + ' ' + row['Movie_Cast'] + ' ' + row['Movie_Director']

df['combined_features'] = df.apply(combine_features, axis=1)

print("Training model (TF-IDF & Cosine Similarity)...")
vectorizer = TfidfVectorizer()
feature_vectors = vectorizer.fit_transform(df['combined_features'])

# Calculate cosine similarity
similarity = cosine_similarity(feature_vectors)

# Create a simplified dataframe to save, to reduce pkl size
movies_df = df[['Movie_ID', 'Movie_Title', 'Movie_Genre', 'Movie_Overview', 'Movie_Release_Date']].copy()

# Fix for indexing
movies_df = movies_df.reset_index(drop=True)

print("Saving models using pickle...")
os.makedirs('model', exist_ok=True)
pickle.dump(movies_df, open('model/movies.pkl', 'wb'))
# Convert similarity matrix to float16 to save space if needed, or keep as is.
pickle.dump(similarity, open('model/similarity.pkl', 'wb'))

print("Model successfully built and saved in 'model/' directory.")
