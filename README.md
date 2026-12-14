# ClientHunter Android app (APK)

1. Create a new empty repo on github.com (e.g. `clienthunter-app`).
2. In this folder:
       git init && git add -A && git commit -m "app"
       git branch -M main
       git remote add origin https://github.com/<you>/clienthunter-app.git
       git push -u origin main
3. GitHub repo -> Actions tab -> "Build APK" runs automatically (about 5-8 min).
4. Open the finished run -> Artifacts -> ClientHunter-apk -> download, unzip -> app-debug.apk
5. Send app-debug.apk to your phone, tap it, allow "install unknown apps".

## Autopilot setup (3 min, all free)
1. emailjs.com -> sign up -> Email Services -> Add Gmail -> copy **Service ID**.
2. Email Templates -> Create: To = {{to_email}}, From name = {{from_name}}, Reply To = {{reply_to}},
   Subject = {{subject}}, Content = <div style="white-space:pre-wrap">{{message}}</div> -> copy **Template ID**.
3. Account -> API keys -> copy **Public Key**.
4. Paste the three values in the app's Settings. (Free plan: 200 emails/month.)
5. Optional Telegram report: @BotFather -> /newbot -> token; message your bot; open
   https://api.telegram.org/bot<TOKEN>/getUpdates to read your chat id.
Client replies arrive in your Gmail (Reply-To). Paste a reply into "Client replied": the AI drafts the answer
and you confirm with one tap.

## Black minimal redesign (v1.1)
- UI: pure black, glass tiles, floating pill nav, dot-grid activity heatmap, bottom-sheet dialogs, toast alerts (no more white native popups).
- `www/css/app.css` all styling and tokens, `www/js/app.js` app logic (unchanged behaviour), `www/js/fx.js` React Bits-style effects
  (count-up, blur text, spotlight card) in plain JS, `www/js/icons.js` Lucide icons inline, `www/fonts/outfit.woff2` bundled font (works offline).
- Capacitor plugins: status-bar, splash-screen, haptics, share, clipboard, browser, app (Android back button).
- Images: `assets/` holds the icon + splash sources; the workflow generates all Android sizes with `@capacitor/assets`.
  Replace `assets/icon-only.png`, `icon-foreground.png`, `splash.png` to change them.

## Platforms (v1.2)
Find tab -> Platforms: choose where to look and how long (1-15 min each). Every selected platform runs as its own agent.
- Direct agents (HackerNews, Mastodon, Reddit, OpenStreetMap) call public APIs and run side by side.
- AI-search agents (Upwork, LinkedIn, X, Facebook, Instagram, Indeed, Justdial, Google Maps and more) use Gemini + Google Search
  limited to that platform's domain, one after another. Links not on the platform's domain are dropped.
- AI-search leads are marked and are never auto-emailed by Autopilot; review the link first.
