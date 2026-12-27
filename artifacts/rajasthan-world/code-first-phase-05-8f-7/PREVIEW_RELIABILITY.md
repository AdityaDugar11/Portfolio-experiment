# F.7 preview

From the repository root, use the same guarded launcher for all jobs.

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-8f-7/run-guarded.py status
python3 artifacts/rajasthan-world/code-first-phase-05-8f-7/run-guarded.py preview
```

Open [http://127.0.0.1:4107/](http://127.0.0.1:4107/). The preview runs in the foreground. Use a separate terminal to stop only this instance.

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-8f-7/run-guarded.py stop
```

After a host restart the listener was absent, port 4107 was free and the preview started successfully from the existing build. Duplicate invocation recognized the same guard PID. Stop and restart were also exercised during rebakes. There is no login service. On a fresh checkout or after a missing ignored build, run the same launcher with **build** before **preview**. The tracked-input-style lod directory in this working copy contains the bake. To regenerate it, start preview, run **bake** from another terminal and restart preview to invalidate its gzip cache. Avoid changing build inputs during a review session.

The launcher uses separate preview and heavy-job flocks. It checks the listener arguments, UID, systemd scope, HTML title and supervisor before targeting a verified pidfd. An unrelated occupant blocks launch and is never stopped. Fedora user scopes cap server memory at 512 MiB, build at 1024 MiB and browser jobs at 2000 MiB. Inherited startup checks require at least 4096 MiB available RAM and less than 4096 MiB GPU usage. Run only one heavy job at a time. Vite is bounded to 90 seconds, the texture pass to 60 seconds and the browser to 240 seconds per profile. Python needs Pillow and NumPy, supplied locally. Only the authoring and validation machine needs these tools.

At the 27 December handoff the launcher reported the preview running on port 4107 under guard PID 90263. This observation expires on shutdown or stop. Use status to check again.
