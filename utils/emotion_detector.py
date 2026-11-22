import cv2
import numpy as np
from tensorflow.keras.models import load_model # type: ignore

# Load OpenCV face detector
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

# Load trained emotion model
model = load_model("models/emotion_model.h5")

# Emotion labels
emotion_labels = [
    "Angry",
    "Disgust",
    "Fear",
    "Happy",
    "Neutral",
    "Sad",
    "Surprise"
]

def detect_faces(image):

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.3,
        minNeighbors=5
    )

    for (x, y, w, h) in faces:

        # Crop face
        face = gray[y:y+h, x:x+w]

        # Resize
        face = cv2.resize(face, (48,48))

        # Normalize
        face = face.astype("float32") / 255.0

        # Reshape
        face = np.expand_dims(face, axis=0)
        face = np.expand_dims(face, axis=-1)

        # Predict
        prediction = model.predict(face, verbose=0)

        emotion = emotion_labels[np.argmax(prediction)]

        # Draw rectangle
        cv2.rectangle(
            image,
            (x,y),
            (x+w,y+h),
            (0,255,0),
            2
        )

        # Display emotion
        cv2.putText(
            image,
            emotion,
            (x,y-10),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            (0,255,0),
            2
        )

    return image