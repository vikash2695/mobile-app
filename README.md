# Mood Tracker Mobile App

Simple React Native (Expo) mobile app for daily mood tracking and monthly score.

## Features
- Select one mood each day (can update same day).
- View monthly history with day-by-day status.
- Monthly score based on `Great` + `Good` moods.

## Monthly Score Formula
- `goodMoodDays = count(mood in [Great, Good])`
- `daysLogged = total logged days in month`
- `monthlyScore = round((goodMoodDays / daysLogged) * 100)`
- If `daysLogged = 0`, score is `0`.

## Run
1. `npm install`
2. `npm run start`
3. Open in Expo Go / simulator.
