#!/usr/bin/env bash
cd "$(dirname "$0")/server"
[ -d venv ] || python3 -m venv venv
source venv/bin/activate
pip install -q -r requirements.txt
python app.py
