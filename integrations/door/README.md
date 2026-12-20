# Door timer for the original BathSafe deployment

This patch is for bhargavv2/bathsafe at 8ac1f4fb15cd62459b1b2c82926d94b960a3b349. The Anish22-vs repository already has the change. Apply only to the original project on a review branch. Keep the existing Google, email and Pi configuration.

From a clean checkout of the original project, run the following in Git Bash.

```sh
git switch -c door-timer
git fetch https://github.com/Anish22-vs/BATHSAFE-.git main
git show FETCH_HEAD:integrations/door/bathsafe-door.patch | git apply --check -
git show FETCH_HEAD:integrations/door/bathsafe-door.patch | git apply -
git diff --stat
git add backend/src/domain/types.ts backend/src/services/BathSafeService.ts backend/tests/bathsafe.test.ts frontend/src/App.tsx frontend/src/types.ts
git commit -m "Start 15 minutes on entry and close on alert-free exit"
git push -u origin door-timer
```

Review the diff, run CI, then merge the branch into the production branch and verify Vercel deployed the new commit. If the patch check fails, stop and reconcile upstream changes. Use persistent storage for live pairing and timers.

## Bench test

1. With a consenting test account, disable emergency escalation during testing. Check the hub says **Door Auto-Start ARMED**. Finish previous timers manually after verifying safety.
2. Run only one Pi bridge in live mode. Allow 60 seconds after Uno reset. Leave a clear target at least 45 cm away and within 4 m.
3. Move in view of the PIR and cross within 35 cm of the ultrasonic sensor for half a second. Move clear again. Look for **Event: entered**, dashboard acknowledgement and a timer close to 15 minutes.
4. Repeat after clearing the doorway. Expect **Event: exited**, then **I’m done** for 30 seconds. A duplicate entry cannot restart an active timer.
5. A sound alert, CO simulation, expired timer or escalation prevents automatic completion. Check on the person and confirm explicitly. CO tests may send real notifications.

The Uno estimates crossings and alternates entry and exit. It cannot tell who walked through or verify a physical door opening. A missed crossing or reset can invert the inferred occupancy. Never rely on this prototype to verify safety.
