Profile pictures for VCR STORY map explorer
1. Put all files in one folder (keep index.html, data.json, build_avatars.py together).
2. In that folder run:   pip install pillow   then   python build_avatars.py
   It reads each streamer's FollowBoard page, saves 96px pictures to avatars/ and writes avatars.json.
   Add --hotlink to keep the original image URLs instead of downloading copies.
3. Players it cannot find are listed at the end. Add them to avatars_manual.json like
   {"Streamer name": "https://static-cdn.jtvnw.net/jtv_user_pictures/....-profile_image-300x300.png"}
   and run the script again (it skips players already done).
4. Serve the folder (python -m http.server) and open index.html. No avatars.json = the site looks as before.
If the first run finds nothing, run: python build_avatars.py --debug s-0011   to see what the page contains.
