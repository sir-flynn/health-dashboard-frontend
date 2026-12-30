# Health dashboard

A gym log for your phone that works out your next set from your last one. You host your own copy, so your training and health data stay with you.

![The home page, a lift, a finished workout and the workout editor, with made-up training](docs/screens.png)

This is the site. The API and the setup guide are in [health-dashboard-backend](https://github.com/sir-flynn/health-dashboard-backend).

- Each lift is one screen: warm-up sets when the muscle is new, then the working sets. Picking how many reps you had left logs the set and starts the rest timer.
- The first workout finds your starting weights. After that, the app says when to add weight, hold or step down.
- Change the plan in the app: gym days, workouts, lifts, sets and your own lifts. Works in kg or lb, with the plates and machine weights your gym has.
- Short workouts at home, such as neck and jaw, sit in their own section and do not count for the gym week.
- Pace this set opens a full-screen pacer with light, sound and vibration. Vibration works in Chrome on Android only, and only while the screen is on, so pocket mode blacks the screen out and ignores touches instead of locking.
- Tap the rest timer to see how long the whole lift still takes. Every lift in the starter plan has form tips.
- Unsaved sets are kept on the phone until the exercise is saved.
- Notes can be written on each exercise and on the whole workout.

There is no account. The first visit asks for the site code, then the phone remembers it.

## Try it on your computer

Run `make demo` in the backend repo. Then here:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and use the code `local-dev`. The workouts are made up, and nothing is saved.

## Run your own copy

Deploy the backend first. Its README has the steps and settings. Then run `./scripts/deploy-site.sh` here.

## Put it on your phone

It opens full screen from its own icon, like an app.

- **iPhone**: open your address in Safari, tap Share, then Add to Home Screen. Keep Open as Web App on if you see it. Some other browsers, such as Brave, cannot do this, but you only need Safari this once.
- **Android**: open it in Chrome, then choose Add to Home screen or Install app from the menu.

On an iPhone the icon keeps its own storage, so enter the site code there once, and save any unfinished exercise in the browser first.

## Apple Health, if you want it

The log works without it. With an iPhone and an Apple Watch, each workout can also show heart rate, sleep, body weight and active energy. Open Apple Health at the bottom of the home page for the steps, with the text to paste and help for common errors. Past workouts can be filled in from a Health export. If you run, the home page shows your last run, your best time over that distance and whether you are getting faster. Runs never change your gym weights.

## Not medical advice

This is a personal training log, not a coach or a medical device. Its suggestions come from simple rules and what you type in. Check with a doctor before you start if you have an injury or a health condition, and stop if something hurts.

## Licence

MIT, see [LICENSE](LICENSE). The Overpass font is under the SIL Open Font License.
