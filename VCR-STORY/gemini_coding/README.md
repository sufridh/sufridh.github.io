# Gemini as a second coder for the video check

Gemini watches the YouTube clips in the coding sheet and codes them with the same rules as you (CODEBOOK.md). You code a calibration sample by hand, and `agreement.py` measures how well the two agree.

## One-time setup (PowerShell)

1. Get a key at https://aistudio.google.com/apikey.
2. Save it **outside this folder**, alone in a file. This folder is inside your public github.io repository, so a key saved here could end up on GitHub.
   ```powershell
   mkdir $HOME\.secrets
   notepad $HOME\.secrets\gemini_key.txt     # paste the key, save, close
   ```
3. Install the library: `pip install google-genai`

## Steps

1. **Code the calibration clips yourself first.** `calibration_clips.txt` lists 35 random clips that have a YouTube link. Code them in the Google Sheet with CODEBOOK.md, without looking at Gemini's answers.
2. **Check the setup without using the API:** `python gemini_code_clips.py --dry-run`
3. **Run Gemini on the calibration clips:** `python gemini_code_clips.py --only-calibration`
   Each video is asked twice, to check consistency. Answers go to `gemini_codes.csv`. You can stop at any time; the next run continues where it left off.
4. **Export your sheet** from Google Sheets as CSV (File, Download, CSV) into this folder, for example as `my_codes.csv`.
5. **Measure agreement:** `python agreement.py --human my_codes.csv`
   - If you vs Gemini on interaction yes/no reaches a kappa of **0.70**, run the rest: `python gemini_code_clips.py`, then code the 28 Twitch-only clips in `gemini_skipped.csv` by hand.
   - If not, look at `disagreements.csv` to see where it goes wrong. Fix the codebook or prompt, or keep coding by hand.
6. **Only when all coding is done**, unblind:
   `python agreement.py --human my_codes.csv --key ..\video_coding_KEY_do_not_open_before_coding.csv`

## Notes

- Model: `gemini-3.5-flash-lite` by default; on 21 Dec it was the only one that accepted video on the free tier. Use the same model for every clip, and name it in your methods. Change it with `--model`.
- Gemini sees only public YouTube videos. Members-only or deleted archives come back as errors or `no_video`.
- Gemini only sees what that streamer's own camera shows. Where both players have YouTube links, the script asks about both videos and counts the strongest interaction seen in either.
- Cost: 122 clips × up to 2 videos × 2 runs = 350 calls of about 3.5 minutes of video each, about 20 hours of video in total. The free tier allows 8 hours of YouTube video a day, so this takes three days free, or one run on a paid key.
