#!/usr/bin/env node
// Manual/live verification against Base mainnet SICEscrow.
// Usage: node verify.mjs [rpcUrl]
const RPC = process.argv[2] || 'https://mainnet.base.org';
const ESCROW = '0x6a156bb17046cb941b79ac7691b242163f98a472';
const SEL = {
  nextTaskId: '0xfdc3d8d7',
  version:    '0xffa1ad74',
  getTask:    '0x1d65e77e',
};

async function rpc(method, params) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
}
function pad32(n) { return BigInt(n).toString(16).padStart(64, '0'); }
function addr(word) { return '0x' + word.slice(24).toLowerCase(); }
function u(hexWord) { return BigInt('0x' + hexWord); }
function fmtUsdc(raw) {
  const v = BigInt(raw); const whole = v / 1000000n; const frac = (v % 1000000n).toString().padStart(6, '0').replace(/0+$/, '');
  return whole.toString() + (frac ? '.' + frac : '.0');
}
function decodeString(hex) {
  const h = hex.slice(2); const len = parseInt(h.slice(64,128),16);
  return Buffer.from(h.slice(128,128+len*2),'hex').toString('utf8');
}
const STATUSES = ['None','Open','Assigned','Submitted','Disputed','Accepted','Refunded','Resolved','Cancelled'];

const version = decodeString(await rpc('eth_call', [{to:ESCROW,data:SEL.version}, 'latest']));
const nextId = Number(BigInt(await rpc('eth_call', [{to:ESCROW,data:SEL.nextTaskId}, 'latest'])));
console.log('contract:', ESCROW);
console.log('version :', version);
console.log('nextTaskId:', nextId, '(tasks 1..' + (nextId-1) + ')');
console.log('---');
for (let i = 1; i < nextId; i++) {
  const hex = (await rpc('eth_call', [{to:ESCROW,data:SEL.getTask + pad32(i)}, 'latest'])).slice(2);
  const words = []; for (let j=0;j<hex.length;j+=64) words.push(hex.slice(j,j+64));
  const w = (k)=>words[k];
  const task = {
    id:i, poster:addr(w(0)), worker:addr(w(1)),
    amountRemaining: fmtUsdc(u(w(2))),
    deadline: new Date(Number(u(w(3)))*1000).toISOString(),
    postedAt: new Date(Number(u(w(4)))*1000).toISOString(),
    submittedAt: Number(u(w(5))) ? new Date(Number(u(w(5)))*1000).toISOString() : null,
    feeBpsSnapshot: Number(u(w(6))),
    status: STATUSES[Number(u(w(7)))] || Number(u(w(7))),
    specHash: '0x'+w(8), resultHash:'0x'+w(9)
  };
  console.log(JSON.stringify(task));
}
