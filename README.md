# Social Media Usage Analyzer

A desktop analytics application built with Python, Tkinter, Pandas, NumPy, Matplotlib, CSV data, and MySQL authentication.

## Additional App: LeetCode Walkthrough Studio

A standalone frontend lives in `walkthrough_app/` and turns selected LeetCode problems into animated walkthroughs with:

- problem statement and constraints
- example cards
- algorithm intuition
- step-by-step algorithm breakdown
- dry run playback with visible state changes
- final time and space complexity cards
- video storyboard preview and WebM export

### Open The Walkthrough App

You can open the file directly in a browser:

```powershell
start .\walkthrough_app\index.html
```

Or serve the folder with a simple static server:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/walkthrough_app/`.

## Features

- Loading screen before the application opens
- Registration screen with MySQL table storage
- Login screen that validates registered users
- Dashboard with:
  - app usage comparison
  - daily average usage
  - most used app
  - pie chart
  - line chart for daily usage trend
  - app summary table
- Input validation for registration, login, and date filters
- CSV dataset with 120 usage records

## Project Structure

- `main.py` - application entry point
- `data/social_media_usage.csv` - sample usage dataset
- `sql/schema.sql` - database and users table script
- `social_media_analyzer/database.py` - MySQL setup and authentication logic
- `social_media_analyzer/analytics.py` - Pandas and NumPy based analytics
- `social_media_analyzer/ui.py` - Tkinter screens and dashboard

## MySQL Setup

The application creates the database and `users` table automatically when the MySQL server is reachable.

Default connection values:

- Host: `localhost`
- Port: `3306`
- User: `root`
- Password: `root`
- Database: `social_media_usage_analyzer`

You can override them with environment variables:

- `SMA_DB_HOST`
- `SMA_DB_PORT`
- `SMA_DB_USER`
- `SMA_DB_PASSWORD`
- `SMA_DB_NAME`

## Install

```powershell
python -m pip install -r requirements.txt
```

## Run

```powershell
python main.py
```

## Notes

- Date filters on the dashboard use the format `YYYY-MM-DD`
- If your MySQL password is not `root`, set `SMA_DB_PASSWORD` before launching the app
- The CSV dataset can be replaced with your own file as long as it keeps the same columns
