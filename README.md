# Meter

Live tok/s in the row below Pi Roam's session composer.

`⚡ 45 tok/s`, `⚡ reading 42%`, `⚡ idle`

## Install

```sh
pi-roam plugin install git:github.com/Ayshinko/pi-roam-meter
```

or **Add plugin** on the Plugins page.

## What it shows

- **Chats on a local [Strata](https://github.com/Niko1221/Strata) server** (a compatible endpoint): what the server says at
  `http://127.0.0.1:8080/metrics`, asked every second while a page shows the chat: its speed, how much of the prompt it
  has read, idle or offline. It is the server's state, whichever chat it works for. Point at it for the last request's
  speed.
- **Other models:** the live speed over a 2.5 s window of the streaming answer, waiting or idle. Token counts are
  estimated (CJK about one per character, other text one per four characters).
- **Average:** in the tooltip. Output tokens divided by the time from an answer's first block to its commit, over the
  answers to your newest message, without tools and prompt processing. It starts over on a reload.

Subscription quota is a separate plugin: [pi-roam-quota](https://github.com/Ayshinko/pi-roam-quota).

MIT
