# BigQuery Release Notes Explorer

A premium, interactive web dashboard built with Python Flask and plain vanilla HTML, CSS (modern dark/light mode with glassmorphism), and JavaScript to track, search, and analyze Google Cloud BigQuery Release Notes.

## Features
- **Live RSS Feed Parsing**: Fetches directly from Google Cloud's BigQuery release notes XML feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
- **Interactive Counters**: Dynamic counters that animate based on the categories (Features, Announcements, Issues, Deprecations) found in the feed.
- **Advanced Filtering**: Filter release notes by category pills, search keywords, and sort by date.
- **Modern Theme Toggle**: Transition smoothly between a premium dark theme and a clean light theme.
- **Deep Linking**: Clickable copy-link icons to get direct anchors to the official release documentation.
- **Cache Support**: Server-side caching (5 minutes) prevents overloading the source RSS feed, with a "Force Feed Sync" button to bypass cache on demand.

## Project Structure
- `app.py`: Flask backend parsing the XML feed and serving the JSON API.
- `templates/index.html`: Clean, accessible HTML5 structure with modern semantic elements.
- `static/style.css`: Responsive typography, custom CSS transitions, and glassmorphic card grids.
- `static/script.js`: State management, real-time regex/text filtering, dynamic rendering, and clipboard actions.
- `requirements.txt`: Specified Python packages (`flask`, `requests`).

## Setup and Running

1. **Navigate to project directory**:
   ```bash
   cd C:\Users\Pccenter\bigquery-release-notes-app
   ```

2. **Initialize virtual environment (if not already done)**:
   ```bash
   python -m venv .venv
   ```

3. **Activate environment & Install dependencies**:
   - On Windows (PowerShell):
     ```powershell
     .\.venv\Scripts\Activate.ps1
     pip install -r requirements.txt
     ```
   - On Linux/macOS:
     ```bash
     source .venv/bin/activate
     pip install -r requirements.txt
     ```

4. **Run the Flask application**:
   ```bash
   python app.py
   ```
   Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your browser.
