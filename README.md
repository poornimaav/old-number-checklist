# Old number checklist

Changing your phone number in India? This page reads a backup of your Android messages and lists the banks, apps and services that text your old number, so you can tick them off as you update each one.

**[Open the page](https://poornimaav.github.io/old-number-checklist/)**. There is nothing to install, and your messages are never uploaded.

![The checklist showing nine places left to update, with banks listed first](screenshot.jpg)

Your messages never leave your device. A [rule at the top of `index.html`](index.html) makes the browser block every network request the page could make, and it uses no code from other sites.

## Use it

1. On your Android phone, make a backup of your messages with the app **SMS Backup & Restore** by SyncTech.
2. Open [the page](https://poornimaav.github.io/old-number-checklist/) and choose the backup. Its name starts with `sms` and ends with `.xml`.
3. Work through the list while the old SIM is still active.
4. Delete the backup when you've finished. It holds all your messages.

No backup yet? Press **Try it with made-up messages**.

## How it sorts senders

| List | What's in it |
|---|---|
| Places to update | Senders of login codes, or messages about an account, bill, policy or card. Also known shops and airlines you have ordered from |
| To check | Couriers, orders from senders it doesn't know, and anything else |
| Adverts only | Nothing but promotions |

Ordinary phone numbers are left out, unless an unknown one sent you a login code.

Names come from sender codes such as `VM-HDFCBK`:

- **In the [built-in list](senders.js):** the company name is shown.
- **Not in the list, but named in the messages:** it says "Probably". For example, `TWCOFE` fits "Third Wave Coffee".
- **Neither:** it shows the code and a sample message, so you can decide.

## What it can't do

- It misses services that never texted you, and messages you deleted.
- It doesn't read picture, group or chat (RCS) messages. It tells you how many it skipped.
- It doesn't change your number anywhere. You do that with each service.
- Names and groups can be wrong. The sender list comes from a community project and isn't official.
- It's made for Indian senders and Android backups. iPhone isn't supported.

## Tests

[Run the tests in your browser](https://poornimaav.github.io/old-number-checklist/tests/). They have passed in Chrome and Edge on Windows. Safari, Firefox and real phones are untested.

If you change the code, test your own copy. In this folder, run the command below (it needs Python), then open <http://localhost:8000/tests/>.

```bash
python -m http.server
```

All messages in the tests are made up. The test files follow the app's published format. A backup made by the app itself hasn't been tried yet.

The rules were also scored on 8,521 different messages from a [public set of labelled Indian texts](https://huggingface.co/datasets/gandharvbakshi/SMS-dataset-sample-10k), part real and part synthetic. Leaving out messages marked as scams or delivery codes:

| | Before tuning on this set | After |
|---|---|---|
| Login codes found | 1,959 of 2,045 (96%) | 1,990 of 2,045 (97%) |
| Other messages mistaken for login codes | 0 of 3,946 | 0 of 3,946 |

The "before" column is the fairer guide to how it does on messages it hasn't seen. None of that set is copied here.

---

The sender list is adapted from [Clear SMS](https://github.com/itsluminous/ClearSMS) (Apache-2.0) and the typeface is Poppins (Open Font License). See [NOTICE](NOTICE). Built with help from Claude Code.
