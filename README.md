# Meter

Live tok/s in the row below Pi Roam's session composer.

`⚡ 45 tok/s · avg 38`

## Install

```sh
pi-roam plugin install git:github.com/Ayshinko/pi-roam-meter
```

or **Add plugin** on the Plugins page.

## Speed

- Live: a 2.5 s window over the streaming answer. Token counts are estimated (CJK about one per character, other text
  one per four characters).
- Average: provider-reported output tokens divided by decode time (first streamed content to commit), over the answers
  to your newest message. Tools and prompt processing are not counted.
- Measured in the open page: it starts over on a reload. Where a provider hides or summarizes thinking, the reported
  tokens include it, so the average can read high.

Subscription quota is a separate plugin: [pi-roam-quota](https://github.com/Ayshinko/pi-roam-quota).

MIT
