"use client";

import { useState } from "react";
import type { RunEvent, BuildResult } from "@agentforge/core";

export default function Home() {
  const [description, setDescription] = useState("");
  const [events, setEvents] = useState<RunEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BuildResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setLoading(true);
    setEvents([]);
    setResult(null);

    try {
      const response = await fetch("/api/build", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          spec: {
            description,
          },
        }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              setEvents((prev) => [...prev, data]);
              
              if (data.step === "complete" && data.data) {
                setResult(data.data as BuildResult);
                setLoading(false);
              } else if (data.step === "error") {
                setLoading(false);
              }
            } catch (err) {
              console.error("Error parsing event:", err);
            }
          }
        }
      }
    } catch (error) {
      console.error("Build failed:", error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans p-8 md:p-24 flex flex-col items-center">
      <div className="w-full max-w-3xl space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">AgentForge</h1>
          <p className="text-zinc-400 text-lg">Zero to Agent in seconds.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-zinc-900 p-6 rounded-2xl border border-zinc-800 shadow-xl">
          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium text-zinc-300">
              Agent Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the agent you want to build (e.g. A stock market research agent that finds undervalued tech stocks...)"
              className="w-full min-h-[120px] bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-700 transition-all resize-none"
              disabled={loading}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !description.trim()}
            className="w-full bg-white text-black font-semibold py-3 px-4 rounded-xl hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-5 h-5 border-2 border-zinc-500 border-t-black rounded-full animate-spin" />
                Building Agent...
              </>
            ) : (
              "Deploy Agent"
            )}
          </button>
        </form>

        {events.length > 0 && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
            <div className="bg-zinc-950 px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="font-semibold text-zinc-100">Build Progress</h2>
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-zinc-700" />
                <div className="w-3 h-3 rounded-full bg-zinc-700" />
                <div className="w-3 h-3 rounded-full bg-zinc-700" />
              </div>
            </div>
            <div className="p-6 space-y-4 font-mono text-sm max-h-[400px] overflow-y-auto">
              {events.map((event, index) => (
                <div key={index} className={`flex items-start gap-4 ${event.status === 'failed' ? 'text-red-400' : 'text-zinc-300'}`}>
                  <div className="text-zinc-500 min-w-[80px]">
                    {new Date(event.timestamp).toLocaleTimeString([], { hour12: false })}
                  </div>
                  <div className="flex-1">
                    <span className="font-semibold text-zinc-100">[{event.step.toUpperCase()}]</span>{" "}
                    {event.message}
                  </div>
                  {event.status === 'running' && (
                    <span className="w-4 h-4 border border-zinc-500 border-t-transparent rounded-full animate-spin" />
                  )}
                  {event.status === 'done' && <span className="text-green-400">✓</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {result && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 space-y-6 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <span className="text-green-400">🎉</span> Deployment Successful
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                <div className="text-sm text-zinc-400">Live URL</div>
                <a href={result.liveUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 font-medium break-all">
                  {result.liveUrl}
                </a>
              </div>
              <div className="space-y-2 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                <div className="text-sm text-zinc-400">Claim URL</div>
                <a href={result.claimUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 font-medium break-all">
                  {result.claimUrl}
                </a>
              </div>
            </div>

            <div className="space-y-2 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
              <div className="text-sm text-zinc-400">Duration</div>
              <div className="text-zinc-100 font-medium">{(result.duration / 1000).toFixed(2)}s</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
