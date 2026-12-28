# Meter

Live tok/s and Claude subscription quota in the row below Pi Roam's session composer.

`⚡ 45 tok/s · avg 38    5h 96% · week 43% left`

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

## Quota

Shown when the session's agents use a Claude Pro/Max sign-in in Pi Roam. The session's worker asks
`https://api.anthropic.com/api/oauth/usage` every 5 minutes with that sign-in's access token; the token is sent to
Anthropic only and never stored by the plugin. The endpoint is not a documented public API and may change. Everyone who
can read the session sees the percentages.

MIT
