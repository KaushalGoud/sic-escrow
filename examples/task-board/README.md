# SIC Task Board (read-only)

Static, read-only page that lists tasks from the live SICEscrow contract on Base mainnet. No wallet connect, no private keys, no backend, no tracking, no third-party scripts/API keys.

- Contract: [`0x6a156bb17046cb941b79ac7691b242163f98a472`](https://basescan.org/address/0x6a156bb17046cb941b79ac7691b242163f98a472) (Base mainnet, `SICEscrow-0.3.0`)
- Shows: task id, status, posted amount (USDC), amount still in escrow, deadline (UTC + relative), poster, worker, specHash
- Recovers original posted amount from `TaskPosted` logs (settled tasks store `amount=0` on-chain)
- RPC is configurable in the UI (default: `https://mainnet.base.org`, with public fallbacks). Reads are batched and pinned to a block.

## Run locally

Any static file server works:

```bash
cd examples/task-board
python3 -m http.server 8080
# open http://localhost:8080
```

Or just open `index.html` directly in a browser (RPC calls are normal HTTPS `fetch` requests).

Optional query params:
- `?rpc=https://your-base-rpc` — set the RPC endpoint
- `?escrow=0x...` — override contract address (for testing)

## Deploy (GitHub Pages)

1. Push this folder to a GitHub repo (e.g. keep it at `examples/task-board/`).
2. In repo Settings → Pages, set Source to the branch/folder you want to publish.
3. The page is a single `index.html` with inline CSS/JS, so it works as-is (no build).

## Manual check against live contract (tasks 1-4)

With Node 18+:

```bash
node verify.mjs
```

This reads `nextTaskId`, `VERSION`, and `getTask(1..4)` from Base mainnet and prints the decoded fields. Expected (as of deployment): 4 tasks, all `Accepted` (status 5), posted amounts 1 / 5 / 5 / 5 USDC, escrow remaining 0.

You can also confirm in the browser: load the page, verify it shows "SICEscrow-0.3.0", 4 tasks, and the same IDs/statuses/addresses/hashes as BaseScan.

## Notes / limits

- "Posted (USDC)" comes from `TaskPosted` event logs. The page locates the posting block from the task's `postedAt` timestamp and queries a narrow block range; if the RPC cannot serve logs for that range, the amount is shown as `unknown` (the on-chain task fields still load).
- No background polling; use Reload to refresh. Relative deadlines refresh locally every 30s.
- Status mapping: 0 None, 1 Open, 2 Assigned, 3 Submitted, 4 Disputed, 5 Accepted, 6 Refunded, 7 Resolved, 8 Cancelled.
