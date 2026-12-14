"""Rebuild all existing standalone app modules and the evidence/media additions."""
from pathlib import Path
import subprocess,sys
repo=Path(__file__).resolve().parents[1]
for name in ['build-completion.py','merge-worldwars.py','embed-review.py','embed-atlas.py','embed-beginner.py','embed-completion.py','embed-experience.py','embed-teacher.py','embed-account.py','embed-back-to-top.py']:
 subprocess.run([sys.executable,str(repo/'scripts'/name)],cwd=repo,check=True)
