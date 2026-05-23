import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "addTrophy", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "emoji", type: "string" }], outputs: [] },
  { name: "getTrophies", type: "function", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "tuple[]", components: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "emoji", type: "string" }, { name: "achievedAt", type: "uint256" }] }] },
  { name: "getFeed", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "owner", type: "address" }, { name: "title", type: "string" }, { name: "emoji", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "totalTrophies", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#f97316";
const EMOJIS = ["🏆", "🥇", "⭐", "🎯", "💡", "🚀", "🔥", "💎", "🎖️", "🌟", "✅", "🎉"];

export default function App() {
  const { isConnected, address } = useAccount();
  const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [emoji, setEmoji] = useState("🏆");
  const [lookupAddr, setLookupAddr] = useState(""); const [done, setDone] = useState(false);

  const { data: myTrophies, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTrophies", args: [address!], query: { enabled: !!address } });
  const { data: feed } = useReadContract({ address: ADDR, abi: ABI, functionName: "getFeed", args: [BigInt(20)], query: { refetchInterval: 10000 } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalTrophies" });
  const { data: lookupTrophies } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTrophies", args: [lookupAddr as `0x${string}`], query: { enabled: lookupAddr.length === 42 } });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setTitle(""); setDescription(""); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const myArr = (myTrophies as any[]) ?? [];
  const feedArr = (feed as any[]) ?? [];
  const lookupArr = (lookupTrophies as any[]) ?? [];

  return (
    <div className="min-h-screen bg-[#080b14]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏆</span>
          <span className="font-bold text-white text-lg">Trophy<span style={{ color: AC }}>Arc</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Arc Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="text-4xl font-black text-white mb-3">Your <span style={{ color: AC }}>Achievements</span></h1>
          <p className="text-slate-400 text-sm">Record your milestones and trophies on-chain. Permanent proof of your journey.</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700 text-slate-400 text-sm">{total?.toString() ?? "0"} trophies earned on Arc</div>
        </div>

        {isConnected && myArr.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wide mb-3">Your Trophies ({myArr.length})</h2>
            <div className="grid grid-cols-2 gap-2">
              {myArr.map((t: any, i: number) => (
                <div key={i} className="rounded-xl p-3 border border-white/8 bg-slate-900/60">
                  <div className="text-2xl mb-1">{t.emoji}</div>
                  <p className="text-white font-bold text-sm">{t.title}</p>
                  {t.description && <p className="text-slate-500 text-xs mt-0.5 truncate">{t.description}</p>}
                  <p className="text-slate-600 text-xs mt-1">{new Date(Number(t.achievedAt) * 1000).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isConnected ? <div className="text-center py-8 text-slate-500">Connect wallet to add trophies</div> : (
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
            <h2 className="font-bold text-white mb-4">Add a Trophy</h2>
            <div className="flex flex-wrap gap-2 mb-3">{EMOJIS.map(e => <button key={e} onClick={() => setEmoji(e)} className={`text-2xl p-2 rounded-xl transition-all ${emoji === e ? "ring-2 scale-110" : "opacity-60 hover:opacity-100"}`} style={emoji === e ? { boxShadow: `0 0 0 2px ${AC}` } : {}}>{e}</button>)}</div>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Achievement title *" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-2" />
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Description (optional)" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-3" />
            {done ? <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>🏆 Trophy added!</div>
              : <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "addTrophy", args: [title, description, emoji] })} disabled={isLoading || !title} className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: AC }}>{isLoading ? (isPending ? "Confirm..." : "Adding...") : `${emoji} Add Trophy`}</button>}
            {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
          </div>
        )}

        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
          <h2 className="font-bold text-white mb-3">Look Up Trophies</h2>
          <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... wallet address" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none font-mono mb-3" />
          {lookupArr.length > 0 && <div className="grid grid-cols-2 gap-2">{lookupArr.map((t: any, i: number) => <div key={i} className="rounded-xl p-3 bg-slate-800/60 border border-white/8"><div className="text-2xl mb-1">{t.emoji}</div><p className="text-white font-bold text-sm">{t.title}</p></div>)}</div>}
          {lookupArr.length === 0 && lookupAddr.length === 42 && <p className="text-slate-500 text-sm">No trophies yet</p>}
        </div>

        <h2 className="text-lg font-bold text-white mb-3">Recent Achievements</h2>
        <div className="space-y-2">
          {feedArr.map((f: any, i: number) => (
            <div key={i} className="flex items-center gap-3 bg-slate-900/60 border border-white/8 rounded-xl px-4 py-3">
              <span className="text-2xl">{f.emoji}</span>
              <div className="flex-1 min-w-0"><p className="text-white font-semibold text-sm truncate">{f.title}</p><p className="text-slate-500 text-xs">{shortAddr(f.owner)} · {formatDistanceToNow(Number(f.timestamp))}</p></div>
            </div>
          ))}
          {feedArr.length === 0 && <div className="text-center py-8 text-slate-500">No trophies yet — earn the first one!</div>}
        </div>
        <footer className="mt-10 text-center text-xs text-slate-600"><p>TrophyArc · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p></footer>
      </main>
    </div>
  );
}
