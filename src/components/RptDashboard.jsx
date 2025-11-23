import React, { useEffect, useMemo, useRef, useState } from "react"
import axios from "axios"
import {
  RadioTower,
  Waves,
  Activity,
  Download,
  PauseCircle,
  PlayCircle,
  ListChecks,
  SignalHigh,
  Table as TableIcon,
} from "lucide-react"

const API = import.meta.env.VITE_API_BASE
const ACCENT = "#00B8B8"

export default function RptDashboard() {
  const [activities, setActivities] = useState([])
  const [live, setLive] = useState(true)
  const [limit, setLimit] = useState(50)
  const [loading, setLoading] = useState(false)

  const tableRef = useRef(null)

  const scrollToTable = () => {
    if (tableRef.current) {
      tableRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    }
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await axios.get(
        `${API}/repeater/activity/?limit=${limit}`
      )

      let records = res.data
      if (Array.isArray(records)) {
        // ok
      } else if (records && Array.isArray(records.results)) {
        records = records.results
      } else {
        records = []
      }

      // Sort newest first if backend doesn’t already
      records.sort((a, b) => {
        const ta = new Date(a.timestamp || a.created_at || 0).getTime()
        const tb = new Date(b.timestamp || b.created_at || 0).getTime()
        return tb - ta
      })

      setActivities(records)
    } catch (error) {
      console.error("Repeater fetch failed:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [limit])

  useEffect(() => {
    if (!live) return
    const id = setInterval(fetchData, 4000)
    return () => clearInterval(id)
  }, [live, limit])

  const lastSnapshot = activities.length ? activities[0] : null
  const lastStats = lastSnapshot?.stats || {}
  const totalForwarded =
    lastStats.tx_total ??
    activities.filter((a) => a.action === "retransmitted").length
  const totalHeard =
    lastStats.rx_total ??
    activities.filter((a) => a.action === "received").length
  const totalFailed = lastStats.failed ?? 0

  const lastVoltage =
    typeof lastSnapshot?.voltage === "number"
      ? lastSnapshot.voltage
      : null
  const lastSignalStrength =
    typeof lastSnapshot?.signal_strength === "number"
      ? lastSnapshot.signal_strength
      : null
  const lastTxPower =
    typeof lastSnapshot?.tx_power === "number"
      ? lastSnapshot.tx_power
      : null

  const uptimeMinutes = useMemo(() => {
    if (activities.length < 2) return 0
    const newest = new Date(
      activities[0].timestamp || activities[0].created_at || 0
    ).getTime()
    const oldest = new Date(
      activities[activities.length - 1].timestamp ||
        activities[activities.length - 1].created_at ||
        0
    ).getTime()
    if (!Number.isFinite(newest) || !Number.isFinite(oldest)) return 0
    if (newest <= oldest) return 0
    return Math.round((newest - oldest) / 60000)
  }, [activities])

  const exportCSV = () => {
    if (!activities.length) return

    const rows = [
      [
        "id",
        "timestamp",
        "device",
        "msg_id",
        "action",
        "voltage",
        "signal_strength",
        "tx_power",
        "rx_total",
        "tx_total",
        "failed",
        "message",
      ],
      ...activities.map((a) => [
        a.id ?? "",
        a.timestamp ?? a.created_at ?? "",
        a.device ?? "",
        a.msg_id ?? "",
        a.action ?? "",
        a.voltage ?? "",
        a.signal_strength ?? "",
        a.tx_power ?? "",
        a.stats?.rx_total ?? "",
        a.stats?.tx_total ?? "",
        a.stats?.failed ?? "",
        (a.message ?? "").replace(/\n/g, " "),
      ]),
    ]

    const csv = rows
      .map((r) =>
        r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n")

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `repeater_activity_${new Date()
      .toISOString()
      .slice(0, 19)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const lastActionPreview =
    lastSnapshot && lastSnapshot.message
      ? lastSnapshot.message.length > 80
        ? lastSnapshot.message.slice(0, 80) + "…"
        : lastSnapshot.message
      : "-"

  const signalLabel =
    lastSignalStrength == null
      ? "—"
      : lastSignalStrength >= 80
      ? "Excellent"
      : lastSignalStrength >= 50
      ? "Good"
      : lastSignalStrength >= 25
      ? "Weak"
      : "Very weak"

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 overflow-x-hidden">
      {/* =============== HERO: REPEATER CONSOLE =============== */}
      <section className="relative min-h-screen flex items-center px-6 py-10 overflow-hidden">
        {/* Base solid */}
        <div
          className="absolute inset-0"
          style={{ backgroundColor: "#020817" }}
          aria-hidden="true"
        />

        {/* Background video layer 1 */}
        <video
          className="absolute inset-0 w-full h-full object-cover pointer-events-none mix-blend-screen"
          src="/bg1.mp4"
          autoPlay
          loop
          muted
          playsInline
          style={{ opacity: 0.35 }}
        />

        {/* Background video layer 2 */}
        <video
          className="absolute inset-0 w-full h-full object-cover pointer-events-none mix-blend-screen"
          src="/bg2.mp4"
          autoPlay
          loop
          muted
          playsInline
          style={{ opacity: 0.18 }}
        />

        {/* Accent glows */}
        <div className="pointer-events-none absolute -top-40 -right-32 w-80 h-80 bg-[#00B8B8]/22 blur-3xl rounded-full" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 w-80 h-80 bg-[#00B8B8]/10 blur-3xl rounded-full" />

        {/* Bottom fade */}
        <div
          className="
            pointer-events-none absolute inset-0
            bg-gradient-to-b
            from-transparent
            via-[#020817F2]
            to-[#020817]
          "
        />

        {/* Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-8">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-1">
            <img
              src="/logo.png"
              alt="Node Labs"
              className="w-24 h-24 object-contain"
            />
            <div className="flex flex-col">
              <span className="text-2xl font-semibold tracking-[0.22em] uppercase text-[#00B8B8]">
                Node Labs
              </span>
              <span className="text-[10px] text-slate-400">
                RF433 Mesh · Repeater Layer
              </span>
            </div>
          </div>

          {/* Heading row */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center">
                <RadioTower className="w-10 h-10" color={ACCENT} />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#00B8B8]">
                  RF433 Repeater Console
                </h1>
                <p className="text-xs md:text-sm text-slate-300">
                  Monitor hops, voltage and signal health across your mesh
                  repeaters.
                </p>
              </div>
            </div>

            <div className="hidden md:flex flex-col items-end gap-1 text-[9px] text-slate-400">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00B8B8] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00B8B8]" />
                </span>
                <span className="text-[#00B8B8]/80">
                  Live polling every 4s
                </span>
              </div>
              <span>{live ? "Streaming enabled" : "Paused snapshot"}</span>
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-2">
            {/* Heard (RX) */}
            <div className="rounded-3xl bg-slate-950/90 border border-[#00B8B8]/35 p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-2xl bg-[#00B8B8]/10 border border-[#00B8B8]/40 flex items-center justify-center">
                  <Waves className="w-3.5 h-3.5" color={ACCENT} />
                </div>
                <span className="text-[9px] font-semibold tracking-[0.16em] uppercase text-[#00B8B8]">
                  Heard (RX)
                </span>
              </div>
              <div className="mt-2 text-2xl md:text-3xl font-semibold text-[#00B8B8]">
                {totalHeard || 0}
              </div>
              <p className="mt-1 text-[9px] text-slate-500">
                Frames captured by the repeater.
              </p>
            </div>

            {/* Forwarded (RTX) */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <ListChecks className="w-3.5 h-3.5 text-slate-100" />
                </div>
                <span className="text-[9px] font-semibold tracking-[0.16em] uppercase text-slate-300">
                  Forwarded (RTX)
                </span>
              </div>
              <div className="mt-2 text-2xl md:text-3xl font-semibold text-slate-100">
                {totalForwarded || 0}
              </div>
              <p className="mt-1 text-[9px] text-slate-500">
                Messages retransmitted onto the mesh.
              </p>
            </div>

            {/* Voltage */}
            <div className="rounded-3xl bg-slate-950/90 border border-[#00B8B8]/25 p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-2xl bg-[#00B8B8]/8 border border-[#00B8B8]/30 flex items-center justify-center">
                  <Activity className="w-3.5 h-3.5" color={ACCENT} />
                </div>
                <span className="text-[9px] font-semibold tracking-[0.16em] uppercase text-[#00B8B8]">
                  Last Voltage
                </span>
              </div>
              <div className="mt-2 text-2xl md:text-3xl font-semibold text-[#00B8B8]">
                {lastVoltage != null ? `${lastVoltage.toFixed(2)}V` : "—"}
              </div>
              <p className="mt-1 text-[9px] text-slate-500">
                Directly reported from the repeater ADC.
              </p>
            </div>

            {/* Link quality */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <SignalHigh className="w-3.5 h-3.5 text-[#00B8B8]" />
                </div>
                <span className="text-[9px] font-semibold tracking-[0.16em] uppercase text-slate-300">
                  Signal health
                </span>
              </div>
              <div className="mt-2 text-2xl md:text-3xl font-semibold text-slate-100">
                {lastSignalStrength != null ? `${lastSignalStrength}%` : "—"}
              </div>
              <p className="mt-1 text-[9px] text-slate-500">
                {signalLabel}
                {uptimeMinutes > 0
                  ? ` · window ~${uptimeMinutes} min`
                  : ""}
              </p>
            </div>
          </div>

          {/* Hero CTAs */}
          <div className="flex flex-wrap gap-3 justify-start md:justify-end">
            <button
              onClick={() => setLive((v) => !v)}
              className={`
                inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[10px] md:text-xs font-semibold
                ${
                  live
                    ? "bg-[#00B8B8] text-slate-950 hover:bg-[#02a1a1]"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }
                transition-all shadow-md shadow-[#00B8B8]/25
              `}
            >
              {live ? (
                <>
                  <PauseCircle className="w-3.5 h-3.5" />
                  Pause live stream
                </>
              ) : (
                <>
                  <PlayCircle className="w-3.5 h-3.5" />
                  Resume live stream
                </>
              )}
            </button>

            <button
              onClick={fetchData}
              className="
                inline-flex items-center gap-2 px-4 py-2 rounded-2xl
                text-[10px] md:text-xs font-semibold
                bg-slate-900/90 text-slate-200 border border-slate-600
                hover:bg-slate-800 transition-all
              "
            >
              <Activity className="w-3.5 h-3.5" />
              Snapshot refresh
            </button>

            <button
              onClick={exportCSV}
              disabled={!activities.length}
              className={`
                inline-flex items-center gap-2 px-4 py-2 rounded-2xl
                text-[10px] md:text-xs font-semibold
                ${
                  activities.length
                    ? "bg-[#00B8B8]/15 text-[#00B8B8] border border-[#00B8B8]/40 hover:bg-[#00B8B8]/25"
                    : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                }
                transition-all
              `}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              onClick={scrollToTable}
              className="
                inline-flex items-center gap-2 px-4 py-2 rounded-2xl
                text-[10px] md:text-xs font-medium
                bg-transparent text-slate-300 border border-slate-700
                hover:bg-slate-900/70 transition-all
              "
            >
              <TableIcon className="w-3.5 h-3.5" />
              Jump to repeater stream
            </button>
          </div>
        </div>
      </section>

      {/* =============== HOW REPEATER WORKS =============== */}
      <section
        className="
          relative
          px-6 pt-16 pb-14
          bg-gradient-to-b
          from-[#020817]
          via-[#021B21]
          to-[#043F45]
          overflow-hidden
        "
      >
        {/* Blends */}
        <div
          className="
            pointer-events-none
            absolute top-0 left-0 right-0
            h-16
            bg-gradient-to-b
            from-[#020817]
            via-[#020817E6]
            to-transparent
          "
        />
        <div
          className="
            pointer-events-none
            absolute bottom-0 left-0 right-0
            h-16
            bg-gradient-to-t
            from-[#043F45]
            via-[#043F45]
            to-transparent
          "
        />

        {/* Glow */}
        <div
          className="
            pointer-events-none
            absolute inset-0
            bg-[radial-gradient(circle_at_top,_rgba(0,184,184,0.10),_transparent)]
          "
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto grid md:grid-cols-[1.7fr,1.5fr] gap-10">
          {/* Narrative */}
          <div className="space-y-5">
            <h2 className="text-2xl md:text-3xl font-semibold text-[#F9FAFB] leading-tight">
              How the Node Labs{" "}
              <span className="text-[#00B8B8]">RF433 repeater path</span> works
            </h2>
            <p className="text-xs md:text-sm text-slate-300 max-w-xl">
              The repeater is the middle hop of your mesh: it hears RF frames,
              reconstructs them, and pushes them back out with live telemetry
              reported to this console.
            </p>

            <div className="space-y-3 text-[11px] md:text-sm text-slate-200">
              <StepItem
                index={1}
                title="RF433 frames heard at the repeater"
                text="The repeater listens on your RF433 band, capturing frames from nearby transmitters and other nodes."
              />
              <StepItem
                index={2}
                title="Frames validated and rebuilt"
                text="IDs and CRC are checked. Only valid messages are reconstructed into clean payloads for onward hops."
              />
              <StepItem
                index={3}
                title="Retransmitted with health stats"
                text="Each retransmit posts voltage, signal strength, and counters to /api/repeater/activity on your backend."
              />
              <StepItem
                index={4}
                title="Visualized here in real time"
                text="This dashboard polls repeater activity so you can see every hop, battery trend, and link-quality drift."
              />
            </div>
          </div>

          {/* Layered cards */}
          <div className="space-y-3">
            <PipelineCard
              label="Stage 01"
              title="Air Interface → Repeater Frontend"
              highlight
              text="Frames from the TX and upstream nodes enter the repeater’s RF front-end."
            />
            <PipelineCard
              label="Stage 02"
              title="Decode & Filter"
              text="Invalid or noisy frames are dropped; only clean messages are kept for retransmit."
            />
            <PipelineCard
              label="Stage 03"
              title="Retransmit + Telemetry"
              text="Forwards messages while sending voltage, signal, and stats to the Node Labs API."
            />
            <PipelineCard
              label="Stage 04"
              title="Analytics & Export"
              text="Use the Repeater Console to inspect traffic, failure counts, and power behaviour over time."
            />
          </div>
        </div>
      </section>

      {/* =============== REPEATER STREAM TABLE =============== */}
      <section
        className="
          relative
          px-6 pt-14 pb-16
          bg-gradient-to-b
          from-[#020817]
          via-[#020817]
          to-[#01060A]
          overflow-hidden
        "
      >
        {/* Top blend */}
        <div
          className="
            pointer-events-none
            absolute top-0 left-0 right-0
            h-16
            bg-gradient-to-b
            from-[#043F45]
            to-transparent
          "
        />

        {/* Glow */}
        <div
          className="
            pointer-events-none
            absolute inset-0
            bg-[radial-gradient(circle_at_bottom,_rgba(0,120,120,0.18),_transparent)]
          "
        />

        <div className="relative z-10 w-full max-w-5xl mx-auto space-y-4">
          {/* Controls row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLive((v) => !v)}
                className={`
                  inline-flex items-center gap-2 px-4 py-2 rounded-2xl
                  text-[10px] md:text-xs font-semibold
                  ${
                    live
                      ? "bg-[#00B8B8] text-slate-950 hover:bg-[#02a1a1]"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                  }
                  transition-all shadow-md shadow-[#00B8B8]/25
                `}
              >
                {live ? (
                  <>
                    <PauseCircle className="w-3.5 h-3.5" />
                    Pause live
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-3.5 h-3.5" />
                    Resume live
                  </>
                )}
              </button>

              <button
                onClick={fetchData}
                className="
                  inline-flex items-center gap-2 px-4 py-2 rounded-2xl
                  text-[10px] md:text-xs font-semibold
                  bg-slate-900/90 text-slate-200 border border-slate-600
                  hover:bg-slate-800 transition-all
                "
              >
                <Activity className="w-3.5 h-3.5" />
                Refresh once
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[9px] md:text-[10px]">
              <span className="text-slate-400">Show</span>
              <select
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value, 10))}
                className="
                  bg-slate-950 border border-slate-700
                  rounded-2xl px-2 py-1 text-[9px] text-slate-200
                  focus:outline-none focus:ring-1 focus:ring-[#00B8B8]/70
                "
              >
                {[20, 50, 100, 200].map((n) => (
                  <option key={n} value={n} className="bg-slate-900">
                    {n}
                  </option>
                ))}
              </select>

              <button
                onClick={exportCSV}
                disabled={!activities.length}
                className={`
                  inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl
                  font-semibold
                  ${
                    activities.length
                      ? "bg-[#00B8B8]/15 text-[#00B8B8] border border-[#00B8B8]/40 hover:bg-[#00B8B8]/25"
                      : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                  }
                `}
              >
                <Download className="w-3 h-3" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Stream table */}
          <div ref={tableRef}>
            {activities.length === 0 ? (
              <div
                className="
                  mt-2 flex flex-col items-center justify-center gap-3
                  py-10 rounded-3xl
                  border border-dashed border-slate-700
                  bg-[#020817]/95
                "
              >
                <div className="w-10 h-10 rounded-2xl bg-slate-900 flex items-center justify-center">
                  <RadioTower className="w-5 h-5 text-slate-500" />
                </div>
                <p className="text-xs md:text-sm text-slate-400 text-center px-6">
                  Waiting for repeater posts… once your Node Labs repeater
                  calls /api/repeater/activity, entries will surface here.
                </p>
              </div>
            ) : (
              <div
                className="
                  mt-2
                  rounded-3xl
                  border border-[#00B8B8]/18
                  bg-[#020817]/98
                  shadow-[0_18px_60px_rgba(0,0,0,0.7)]
                  overflow-hidden
                "
              >
                {/* Header strip */}
                <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00B8B8]" />
                    <span className="text-[9px] uppercase tracking-[0.16em] text-slate-400">
                      Repeater activity stream
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500">
                    Auto-refresh {live ? "on (4s)" : "paused"}
                    {loading ? " · loading…" : ""}
                  </span>
                </div>

                <table className="w-full text-[10px] md:text-xs">
                  <thead className="bg-slate-950/90 text-slate-400">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium">
                        Time
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Device
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Action
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Msg ID
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Voltage
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Signal
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Message
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((a, i) => (
                      <tr
                        key={a.id || `${a.timestamp || a.created_at}-${i}`}
                        className="
                          border-t border-slate-900/80
                          hover:bg-slate-900/80
                          transition-colors
                        "
                      >
                        <td className="px-4 py-2 text-slate-400 whitespace-nowrap">
                          {a.timestamp || a.created_at
                            ? new Date(
                                a.timestamp || a.created_at
                              ).toLocaleTimeString()
                            : "–"}
                        </td>
                        <td className="px-4 py-2 text-slate-200 whitespace-nowrap">
                          {a.device || "RPT"}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap">
                          <span
                            className={`
                              inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold
                              ${
                                a.action === "retransmitted"
                                  ? "bg-[#00B8B8]/12 text-[#00B8B8] border border-[#00B8B8]/40"
                                  : "bg-slate-800 text-slate-200 border border-slate-600"
                              }
                            `}
                          >
                            {a.action || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-400 whitespace-nowrap">
                          {a.msg_id ?? "–"}
                        </td>
                        <td className="px-4 py-2 text-slate-300 whitespace-nowrap">
                          {a.voltage != null
                            ? `${Number(a.voltage).toFixed(2)}V`
                            : "—"}
                        </td>
                        <td className="px-4 py-2 text-slate-300 whitespace-nowrap">
                          {a.signal_strength != null
                            ? `${a.signal_strength}%`
                            : "—"}
                        </td>
                        <td className="px-4 py-2 text-slate-100">
                          {(a.message || "").length > 120
                            ? (a.message || "").slice(0, 120) + "…"
                            : a.message || ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Hint */}
          <div
            className="
              mt-3 p-3.5
              rounded-2xl
              border border-[#00B8B8]/20
              bg-[#00B8B8]/5
              text-[9px] md:text-[10px]
              text-[#c6fdfd]
              flex items-start gap-2
            "
          >
            <Waves className="w-3.5 h-3.5 mt-0.5" color={ACCENT} />
            <p>
              The ESP32 repeater calls{" "}
              <code className="px-1">/api/repeater/activity/</code> with each
              received / retransmitted message plus live stats. This console
              gives you one pane of glass to monitor hop behaviour, power, and
              link quality.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

/* Helpers */

function StepItem({ index, title, text }) {
  return (
    <div className="flex gap-3">
      <div className="mt-1 h-5 w-5 rounded-full bg-[#00B8B8]/90 text-[10px] flex items-center justify-center font-bold text-slate-950">
        {index}
      </div>
      <div>
        <p className="font-semibold text-[#00B8B8]">{title}</p>
        <p className="text-slate-400">{text}</p>
      </div>
    </div>
  )
}

function PipelineCard({ label, title, text, highlight }) {
  return (
    <div
      className={`
        rounded-3xl px-4 py-3 flex flex-col gap-1
        ${
          highlight
            ? "bg-gradient-to-r from-[#00B8B8]/16 via-[#020817] to-[#020817] border border-[#00B8B8]/40"
            : "bg-slate-950/85 border border-slate-800"
        }
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-slate-100">
          {title}
        </p>
        <span
          className={`
            text-[9px]
            ${highlight ? "text-[#00B8B8]" : "text-slate-500"}
          `}
        >
          {label}
        </span>
      </div>
      <p className="text-[10px] text-slate-400">{text}</p>
    </div>
  )
}
