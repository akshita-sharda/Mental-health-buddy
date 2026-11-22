import streamlit as st
import cv2
import numpy as np
import pandas as pd
import plotly.graph_objects as go
from datetime import datetime
from utils.emotion_detector import detect_faces
from utils.coping_tips import get_tip

# ---------------------------------------------
# PAGE CONFIG
# ---------------------------------------------

st.set_page_config(
    page_title="AI Mental Health Buddy",
    page_icon="🧠",
    layout="wide"
)

# ---------------------------------------------
# CUSTOM CSS
# ---------------------------------------------

st.markdown("""
<style>

html, body, [class*="css"]{
    background:#f5f7fb;
    font-family:'Segoe UI';
}

.main-title{
    font-size:42px;
    font-weight:800;
    color:#6C63FF;
}

.subtitle{
    font-size:18px;
    color:#666;
}

.card{
    background:white;
    padding:20px;
    border-radius:15px;
    box-shadow:0px 4px 12px rgba(0,0,0,0.08);
    margin-bottom:20px;
}

.metric{
    text-align:center;
    padding:15px;
    background:#ffffff;
    border-radius:15px;
    box-shadow:0px 2px 10px rgba(0,0,0,.05);
}

.tip{
    background:#E3F2FD;
    padding:15px;
    border-radius:12px;
}

</style>
""", unsafe_allow_html=True)

# ---------------------------------------------
# SIDEBAR
# ---------------------------------------------

with st.sidebar:

    st.title("🧠 Mental Health Buddy")

    st.markdown("---")

    username = st.text_input(
        "Your Name",
        placeholder="Enter your name"
    )

    st.success("AI Model Loaded")

    st.info("TensorFlow CNN")

    st.write("Version 2.0")

    st.markdown("---")

    st.write("Today's Date")

    st.write(datetime.now().strftime("%d %B %Y"))

# ---------------------------------------------
# HEADER
# ---------------------------------------------

st.markdown(
    '<p class="main-title">🧠 AI Mental Health Buddy</p>',
    unsafe_allow_html=True
)

st.markdown(
    '<p class="subtitle">Emotion Recognition using TensorFlow + OpenCV</p>',
    unsafe_allow_html=True
)

if username != "":
    st.success(f"Welcome {username} 👋")

st.divider()

# ---------------------------------------------
# INPUT METHOD
# ---------------------------------------------

tab1, tab2 = st.tabs([
    "📷 Webcam",
    "🖼 Upload Image"
])

captured_frame = None

with tab1:

    camera = st.camera_input(
        "Take a Picture"
    )

    if camera is not None:

        bytes_data = camera.getvalue()

        np_array = np.frombuffer(
            bytes_data,
            np.uint8
        )

        captured_frame = cv2.imdecode(
            np_array,
            cv2.IMREAD_COLOR
        )

with tab2:

    uploaded = st.file_uploader(
        "Upload Image",
        type=["jpg","jpeg","png"]
    )

    if uploaded is not None:

        file_bytes = np.asarray(
            bytearray(uploaded.read()),
            dtype=np.uint8
        )

        captured_frame = cv2.imdecode(
            file_bytes,
            cv2.IMREAD_COLOR
        )

# ---------------------------------------------
# PROCESS IMAGE
# ---------------------------------------------

if captured_frame is not None:

    frame = detect_faces(captured_frame)

    frame = cv2.cvtColor(
        frame,
        cv2.COLOR_BGR2RGB
    )

    left,right = st.columns([1.3,1])

    with left:

        st.image(
            frame,
            use_container_width=True
        )

    with right:

        st.markdown(
            "<div class='card'>",
            unsafe_allow_html=True
        )

        st.subheader("😊 Emotion Analysis")

        st.metric(
            "Detected Emotion",
            "Prediction Available"
        )

        st.metric(
            "Confidence",
            "Coming Soon"
        )

        st.metric(
            "Faces",
            "1"
        )

        st.markdown("</div>",
        unsafe_allow_html=True)

        st.markdown("### 📊 Emotion Confidence")

        fig = go.Figure()

        fig.add_trace(go.Bar(
            x=[
                "Angry",
                "Disgust",
                "Fear",
                "Happy",
                "Neutral",
                "Sad",
                "Surprise"
            ],
            y=[4,2,5,85,2,1,1]
        ))

        fig.update_layout(
            height=350
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )
                # -------------------------------------------------
        # WELLNESS RECOMMENDATIONS
        # -------------------------------------------------

        st.markdown("---")

        st.subheader("💙 Wellness Recommendations")

        st.info(get_tip("Happy"))

        col1, col2 = st.columns(2)

        with col1:
            st.success("🥗 Food")
            st.write("Fresh fruits")
            st.write("Drink plenty of water")

        with col2:
            st.success("🎵 Music")
            st.write("Lo-fi Chill")
            st.write("Nature Sounds")

        st.success("📖 Quote")

        st.write(
            "\"Every day may not be good, but there is something good in every day.\""
        )

        st.success("🧘 Activity")

        st.write(
            "Take a 10-minute walk outdoors or practice deep breathing."
        )

        st.markdown("---")

# -------------------------------------------------
# MOOD JOURNAL
# -------------------------------------------------

st.subheader("📝 Mood Journal")

journal = st.text_area(
    "How are you feeling today?",
    height=150
)

if st.button("💾 Save Journal"):

    df = pd.DataFrame({
        "Date":[datetime.now().strftime("%d-%m-%Y %H:%M")],
        "Journal":[journal]
    })

    try:

        old = pd.read_csv("data/journal.csv")

        df = pd.concat([old,df],ignore_index=True)

    except:
        pass

    df.to_csv(
        "data/journal.csv",
        index=False
    )

    st.success("Journal Saved Successfully!")

# -------------------------------------------------
# MOOD HISTORY
# -------------------------------------------------

st.divider()

st.subheader("📅 Mood History")

try:

    history = pd.read_csv("data/journal.csv")

    st.dataframe(
        history,
        use_container_width=True
    )

except:

    st.info("No journal entries yet.")

# -------------------------------------------------
# DOWNLOAD REPORT
# -------------------------------------------------

st.divider()

st.subheader("📄 Download Report")

report = f"""
AI Mental Health Buddy Report

Date:
{datetime.now()}

User:
{username}

Emotion:
Prediction Available

Confidence:
Coming Soon

Journal:
{journal}
"""

st.download_button(

    label="⬇ Download Report",

    data=report,

    file_name="mental_health_report.txt",

    mime="text/plain"

)

# -------------------------------------------------
# FOOTER
# -------------------------------------------------

st.divider()

col1,col2,col3 = st.columns(3)

with col1:

    st.metric(
        "AI Status",
        "Running"
    )

with col2:

    st.metric(
        "Framework",
        "TensorFlow"
    )

with col3:

    st.metric(
        "Version",
        "2.0"
    )
# ==========================================================
# PROCESS IMAGE
# ==========================================================

if captured_frame is not None:

    (
        frame,
        emotion,
        confidence,
        probabilities,
        face_count,
        inference_time
    ) = detect_faces(captured_frame)

    frame = cv2.cvtColor(
        frame,
        cv2.COLOR_BGR2RGB
    )

    emoji = {

        "Happy":"😄",
        "Sad":"😔",
        "Angry":"😠",
        "Fear":"😨",
        "Neutral":"😐",
        "Surprise":"😲",
        "Disgust":"🤢",
        "No Face":"❓"

    }

    left,right = st.columns(
        [1.35,1]
    )

    with left:

        st.image(
            frame,
            use_container_width=True
        )

    with right:

        st.markdown(
            f"""
            <div class="card">

            <h2 style="text-align:center;">
            {emoji.get(emotion,"🙂")} {emotion}
            </h2>

            </div>
            """,
            unsafe_allow_html=True
        )

        c1,c2 = st.columns(2)

        with c1:

            st.metric(

                "Confidence",

                f"{confidence:.2f}%"

            )

        with c2:

            st.metric(

                "Faces",

                face_count

            )

        c3,c4 = st.columns(2)

        with c3:

            st.metric(

                "Inference",

                f"{inference_time:.3f}s"

            )

        with c4:

            if confidence >= 90:

                status = "Excellent"

            elif confidence >= 75:

                status = "Good"

            elif confidence >= 60:

                status = "Average"

            else:

                status = "Low"

            st.metric(

                "Prediction",

                status

            )

        st.progress(

            min(confidence/100,1.0)

        )

        st.write(

            f"Model Confidence : **{confidence:.2f}%**"

        )

        st.divider()

        st.subheader("📊 Emotion Probability")

        fig = go.Figure()

        fig.add_trace(

            go.Bar(

                x=list(probabilities.keys()),

                y=list(probabilities.values())

            )

        )

        fig.update_layout(

            height=350,

            title="Prediction Probability",

            xaxis_title="Emotion",

            yaxis_title="Confidence (%)"

        )

        st.plotly_chart(

            fig,

            use_container_width=True

        )

        dominant = max(

            probabilities,

            key=probabilities.get

        )

        st.success(

            f"Dominant Emotion : **{dominant}**"

        )
        # ==========================================================
# WELLNESS RECOMMENDATIONS
# ==========================================================

st.divider()

st.header("💙 Personalized Wellness")

tips = {

    "Happy":
    "Keep spreading positivity! Maintain your routine and celebrate your progress.",

    "Sad":
    "Talk to someone you trust, take a short walk, and remember difficult moments don't last forever.",

    "Angry":
    "Pause for a few deep breaths before reacting. Channel your energy into something productive.",

    "Fear":
    "Ground yourself by focusing on your breathing and remind yourself that fear often feels bigger than reality.",

    "Neutral":
    "You're in a balanced state. Try learning something new or practicing gratitude today.",

    "Surprise":
    "Take a moment to process what's happened before making decisions.",

    "Disgust":
    "Step away from the situation for a few minutes and return with a fresh perspective."
}

quotes = {

    "Happy":
    "😊 Happiness grows when it's shared.",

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
    "🍃 Let go of what drains your peace."
}

music = {

    "Happy":"Upbeat Pop • Feel Good Mix • Indie Hits",

    "Sad":"Lo-fi Beats • Calm Piano • Acoustic",

    "Angry":"Meditation Music • Rain Sounds • Instrumentals",

    "Fear":"Nature Sounds • Soft Piano • Ambient",

    "Neutral":"Jazz • Chillhop • Coffeehouse Mix",

    "Surprise":"Relaxing Instrumentals",

    "Disgust":"Peaceful Meditation Playlist"
}

food = {

    "Happy":"Fresh Fruits 🍎  Yogurt 🥣",

    "Sad":"Dark Chocolate 🍫  Nuts 🥜  Banana 🍌",

    "Angry":"Green Tea 🍵  Salad 🥗",

    "Fear":"Warm Soup 🍜  Herbal Tea 🍵",

    "Neutral":"Balanced Home-cooked Meal 🍲",

    "Surprise":"Hydrate 💧 and Eat Light",

    "Disgust":"Fresh Juice 🧃  Fruits 🍇"
}

exercise = {

    "Happy":"30-minute walk 🚶",

    "Sad":"Light Yoga 🧘",

    "Angry":"Box Breathing + Stretching",

    "Fear":"Meditation (10 mins)",

    "Neutral":"Cycling 🚴",

    "Surprise":"Deep Breathing",

    "Disgust":"Gentle Walk"
}

sleep = {

    "Happy":"7-8 Hours 😴",

    "Sad":"Try sleeping before 11 PM",

    "Angry":"Avoid screens before bedtime",

    "Fear":"Read a book before sleeping",

    "Neutral":"Maintain your schedule",

    "Surprise":"Relax before bed",

    "Disgust":"Get enough rest"
}

left,right = st.columns(2)

with left:

    st.info("💡 Coping Tip")

    st.write(

        tips.get(
            emotion,
            "Take care of yourself."
        )

    )

    st.success("💬 Quote")

    st.write(

        quotes.get(
            emotion
        )

    )

    st.warning("🎵 Recommended Music")

    st.write(

        music.get(
            emotion
        )

    )

with right:

    st.success("🍎 Food Suggestion")

    st.write(

        food.get(
            emotion
        )

    )

    st.info("🧘 Activity")

    st.write(

        exercise.get(
            emotion
        )

    )

    st.warning("😴 Sleep")

    st.write(

        sleep.get(
            emotion
        )

    )

st.divider()

st.header("🫁 60-Second Breathing Exercise")

st.write("""

1️⃣ Inhale slowly for **4 seconds**

2️⃣ Hold your breath for **4 seconds**

3️⃣ Exhale gently for **6 seconds**

4️⃣ Repeat for one minute.

""")

st.progress(100)

st.divider()

st.header("💧 Daily Wellness Checklist")

water = st.checkbox("💧 Drank enough water today")

exercise_done = st.checkbox("🏃 Exercised today")

sleep_done = st.checkbox("😴 Slept at least 7 hours")

healthy_food = st.checkbox("🥗 Ate healthy meals")

journal_done = st.checkbox("📝 Wrote today's journal")

score = sum([

    water,

    exercise_done,

    sleep_done,

    healthy_food,

    journal_done

])

wellness_score = score * 20

st.metric(

    "Overall Wellness Score",

    f"{wellness_score}%"

)

if wellness_score >= 80:

    st.success("Excellent! Keep maintaining your healthy routine. 🌟")

elif wellness_score >= 60:

    st.info("You're doing well. A little more consistency will help. 💙")

elif wellness_score >= 40:

    st.warning("Take a little extra care of yourself today. 🌿")

else:

    st.error("Your wellbeing deserves attention. Consider taking a break and practicing self-care. ❤️")
# ==========================================================
# MOOD JOURNAL
# ==========================================================

st.divider()

st.header("📝 Daily Mood Journal")

journal = st.text_area(
    "Write about your day...",
    height=180,
    placeholder="How are you feeling today?"
)

note = st.text_input(
    "One thing you're grateful for today 🌸"
)

if st.button("💾 Save Today's Mood", use_container_width=True):

    new_entry = pd.DataFrame({

        "Date":[datetime.now().strftime("%d-%m-%Y %H:%M")],

        "Emotion":[emotion],

        "Confidence":[round(confidence,2)],

        "Journal":[journal],

        "Gratitude":[note]

    })

    try:

        history = pd.read_csv(
            "data/mood_history.csv"
        )

        history = pd.concat(
            [history,new_entry],
            ignore_index=True
        )

    except:

        history = new_entry

    history.to_csv(

        "data/mood_history.csv",

        index=False

    )

    st.success("Today's mood has been saved successfully! 💙")
# ==========================================================
# AI INSIGHTS
# ==========================================================

st.divider()

st.header("🧠 AI Insights")

try:

    dominant_emotion = history["Emotion"].value_counts().idxmax()

    avg_confidence = history["Confidence"].mean()

    total_entries = len(history)

    if dominant_emotion == "Happy":

        insight = """
Your recent mood history shows that you are generally experiencing
positive emotions. Continue maintaining your healthy routine,
stay socially connected, and keep practicing gratitude.
"""

    elif dominant_emotion == "Sad":

        insight = """
Your mood history suggests you may have been feeling low recently.
Consider spending time with family or friends, engaging in hobbies,
and don't hesitate to seek support if these feelings continue.
"""

    elif dominant_emotion == "Angry":

        insight = """
Your emotional history indicates frequent feelings of anger.
Breathing exercises, meditation, regular physical activity,
and taking breaks before reacting may help.
"""

    elif dominant_emotion == "Fear":

        insight = """
You appear to have experienced anxiety or fear several times.
Grounding exercises, mindfulness, and talking with someone you trust
can be helpful.
"""

    elif dominant_emotion == "Neutral":

        insight = """
Your emotional state appears balanced.
This is a great opportunity to develop new habits and continue
maintaining your wellbeing.
"""

    elif dominant_emotion == "Surprise":

        insight = """
Your emotions show frequent unexpected experiences.
Take time to reflect before making important decisions.
"""

    else:

        insight = """
Remember to take care of your mental health every day.
Small positive habits create long-term wellbeing.
"""

    st.success(insight)

except:

    st.info("Save more mood entries to receive personalized AI insights.")
