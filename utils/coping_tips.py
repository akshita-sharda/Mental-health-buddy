# ==========================================================
# AI Mental Health Buddy
# Coping Tips Module
# ==========================================================

tips = {

    "Happy":
    "Keep spreading positivity! Celebrate your achievements and maintain your healthy routine.",

    "Sad":
    "Talk to someone you trust, listen to calming music, and remember that difficult moments pass.",

    "Angry":
    "Pause before reacting. Try deep breathing, stretching, or taking a short walk.",

    "Fear":
    "Ground yourself by focusing on your breathing and remind yourself that you're safe.",

    "Neutral":
    "You're emotionally balanced. This is a great time to learn something new.",

    "Surprise":
    "Take a moment to process unexpected events before making decisions.",

    "Disgust":
    "Step away for a few minutes and allow yourself time to reset emotionally."
}


quotes = {

    "Happy":
    "😊 Happiness grows when it is shared.",

    "Sad":
    "🌈 Every storm eventually runs out of rain.",

    "Angry":
    "🔥 Respond with patience instead of reacting with anger.",

    "Fear":
    "🦋 Courage is moving forward despite being afraid.",

    "Neutral":
    "🌿 Small improvements every day create remarkable results.",

    "Surprise":
    "✨ Sometimes unexpected moments become life's best memories.",

    "Disgust":
    "🍃 Protect your peace."
}


music = {

    "Happy":
    [
        "Happy Hits",
        "Feel Good Pop",
        "Dance Mix"
    ],

    "Sad":
    [
        "Lo-fi Beats",
        "Soft Piano",
        "Acoustic Chill"
    ],

    "Angry":
    [
        "Meditation Music",
        "Nature Sounds",
        "Rain Sounds"
    ],

    "Fear":
    [
        "Ambient Relaxation",
        "Deep Focus",
        "Peaceful Piano"
    ],

    "Neutral":
    [
        "Jazz Cafe",
        "Chillhop",
        "Coffeehouse Mix"
    ],

    "Surprise":
    [
        "Instrumental",
        "Relaxing Guitar"
    ],

    "Disgust":
    [
        "Nature Playlist",
        "Calm Instrumentals"
    ]
}


food = {

    "Happy":
    [
        "Fresh Fruits 🍎",
        "Yogurt 🥣",
        "Smoothies 🥤"
    ],

    "Sad":
    [
        "Dark Chocolate 🍫",
        "Banana 🍌",
        "Nuts 🥜"
    ],

    "Angry":
    [
        "Green Tea 🍵",
        "Salad 🥗",
        "Water 💧"
    ],

    "Fear":
    [
        "Warm Soup 🍜",
        "Herbal Tea 🍵"
    ],

    "Neutral":
    [
        "Balanced Meal 🍲",
        "Fresh Juice 🧃"
    ],

    "Surprise":
    [
        "Light Snacks",
        "Water 💧"
    ],

    "Disgust":
    [
        "Fresh Fruits 🍇",
        "Juice 🧃"
    ]
}


exercise = {

    "Happy":
    "30-minute Walk 🚶",

    "Sad":
    "Yoga 🧘",

    "Angry":
    "Stretching + Box Breathing",

    "Fear":
    "Meditation (10 min)",

    "Neutral":
    "Cycling 🚴",

    "Surprise":
    "Deep Breathing",

    "Disgust":
    "Nature Walk 🌳"
}


sleep = {

    "Happy":
    "7-8 Hours",

    "Sad":
    "Sleep before 11 PM",

    "Angry":
    "Avoid screens before bedtime",

    "Fear":
    "Read a book before sleeping",

    "Neutral":
    "Maintain your sleep schedule",

    "Surprise":
    "Relax before sleeping",

    "Disgust":
    "Take enough rest"
}


def get_tip(emotion):
    return tips.get(
        emotion,
        "Take care of yourself today."
    )


def get_quote(emotion):
    return quotes.get(
        emotion,
        "Believe in yourself."
    )


def get_music(emotion):
    return music.get(
        emotion,
        ["Relaxing Playlist"]
    )


def get_food(emotion):
    return food.get(
        emotion,
        ["Healthy Meal"]
    )


def get_exercise(emotion):
    return exercise.get(
        emotion,
        "Take a short walk."
    )


def get_sleep(emotion):
    return sleep.get(
        emotion,
        "Try to sleep for 7-8 hours."
    )