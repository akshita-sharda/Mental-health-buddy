from tensorflow.keras.models import load_model # type: ignore

print("Loading model...")

model = load_model("models/emotion_model.h5")

print("✅ Model loaded successfully!")

print("Input Shape:", model.input_shape)
print("Output Shape:", model.output_shape)

model.summary()