import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator # type: ignore
from tensorflow.keras.models import Sequential # pyright: ignore[reportMissingModuleSource]
from tensorflow.keras.layers import ( # pyright: ignore[reportMissingModuleSource]
    Conv2D,
    MaxPooling2D,
    Flatten,
    Dense,
    Dropout,
    BatchNormalization
)
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint # pyright: ignore[reportMissingModuleSource]
import os

# ==========================
# Dataset Paths
# ==========================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

train_path = os.path.join(BASE_DIR, "train")
test_path = os.path.join(BASE_DIR, "test")

# ==========================
# Parameters
# ==========================

IMG_SIZE = 48
BATCH_SIZE = 64
EPOCHS = 20

# ==========================
# Data Augmentation
# ==========================

train_datagen = ImageDataGenerator(
    rescale=1.0 / 255,
    rotation_range=20,
    zoom_range=0.2,
    horizontal_flip=True
)

test_datagen = ImageDataGenerator(
    rescale=1.0 / 255
)

train_generator = train_datagen.flow_from_directory(
    train_path,
    target_size=(IMG_SIZE, IMG_SIZE),
    color_mode="grayscale",
    batch_size=BATCH_SIZE,
    class_mode="categorical"
)

test_generator = test_datagen.flow_from_directory(
    test_path,
    target_size=(IMG_SIZE, IMG_SIZE),
    color_mode="grayscale",
    batch_size=BATCH_SIZE,
    class_mode="categorical"
)

print("\nDataset Loaded Successfully!")
print(train_generator.class_indices)

# ==========================
# CNN MODEL
# ==========================

model = Sequential()

# Block 1
model.add(
    Conv2D(
        32,
        (3, 3),
        activation="relu",
        input_shape=(48, 48, 1)
    )
)
model.add(BatchNormalization())
model.add(MaxPooling2D(pool_size=(2, 2)))
model.add(Dropout(0.25))

# Block 2
model.add(
    Conv2D(
        64,
        (3, 3),
        activation="relu"
    )
)
model.add(BatchNormalization())
model.add(MaxPooling2D(pool_size=(2, 2)))
model.add(Dropout(0.25))

# Block 3
model.add(
    Conv2D(
        128,
        (3, 3),
        activation="relu"
    )
)
model.add(BatchNormalization())
model.add(MaxPooling2D(pool_size=(2, 2)))
model.add(Dropout(0.25))

# Flatten
model.add(Flatten())

# Dense Layer
model.add(Dense(256, activation="relu"))
model.add(Dropout(0.5))

# Output Layer
model.add(Dense(7, activation="softmax"))

# ==========================
# Compile
# ==========================

model.compile(
    optimizer="adam",
    loss="categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# ==========================
# Callbacks
# ==========================

checkpoint = ModelCheckpoint(
    os.path.join(BASE_DIR, "models", "emotion_model.h5"),
    monitor="val_accuracy",
    save_best_only=True,
    verbose=1
)

early_stop = EarlyStopping(
    monitor="val_loss",
    patience=5,
    restore_best_weights=True
)

# ==========================
# Training
# ==========================

history = model.fit(
    train_generator,
    validation_data=test_generator,
    epochs=EPOCHS,
    callbacks=[checkpoint, early_stop]
)

# ==========================
# Final Save
# ==========================

model.save(
    os.path.join(BASE_DIR, "models", "emotion_model.h5")
)

print("\n===================================")
print("✅ Training Completed Successfully!")
print("✅ Model Saved in models/")
print("===================================")