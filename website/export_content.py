"""Regenerate the browser's offline exercise/practice catalogue after content edits."""
import json
from pathlib import Path
from website.experience import EXERCISES,SCENARIOS

target=Path(__file__).parent/'dist/assets/companion-content.json'
target.write_text(json.dumps({'exercises':EXERCISES,'practice':SCENARIOS},ensure_ascii=False,indent=2),encoding='utf-8')
print(target)
