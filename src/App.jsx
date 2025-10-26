// Updated version with vibration feedback added for mobile (when switching phases)

import React, { useEffect, useRef, useState } from 'react'
import SlotWheel from './components/SlotWheel'
import confetti from 'canvas-confetti'

function useBeep() {
  const ctxRef = useRef(null)
  useEffect(() => {
    try {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      ctxRef.current = null
    }
  }, [])

  const beep = (freq = 1200, duration = 0.08) => {
    const ctx = ctxRef.current
    if (!ctx) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01)
    o.connect(g)
    g.connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + duration)
  }

  return beep
}

export default function App() {
  const [rounds, setRounds] = useState(3)
  const [workTime, setWorkTime] = useState(45)
  const [restTime, setRestTime] = useState(15)
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState('idle')
  const [timeLeft, setTimeLeft] = useState(0)
  const [currentRound, setCurrentRound] = useState(0)

  const roundsLeftRef = useRef(0)
  const timerRef = useRef(null)
  const beep = useBeep()

  useEffect(() => () => clearInterval(timerRef.current), [])

  const vibrate = (duration = 200) => {
    if (navigator.vibrate) navigator.vibrate(duration)
  }

  const playCountdownBeep = (n) => {
    const freq = 1200 + (3 - n) * 200
    beep(freq, 0.08)
  }

  const startSequence = () => {
    setRunning(true)
    setPhase('starting')
    setCurrentRound(1)
    roundsLeftRef.current = rounds
    vibrate(150)

    let t = 5
    setTimeLeft(t)
    timerRef.current = setInterval(() => {
      t -= 1
      setTimeLeft(t)
      if (t <= 3 && t >= 0) playCountdownBeep(t)
      if (t <= 0) {
        clearInterval(timerRef.current)
        setPhase('work')
        vibrate(300)
        runTimer(workTime, 'rest')
      }
    }, 1000)
  }

  const runTimer = (durationSeconds, nextPhase) => {
    let t = durationSeconds
    setTimeLeft(t)
    timerRef.current = setInterval(() => {
      t -= 1
      if (t <= 3 && t >= 0) playCountdownBeep(t)
      setTimeLeft(t)
      if (t <= 0) {
        clearInterval(timerRef.current)
        if (phase === 'work') {
          setPhase('rest')
          vibrate(200)
          runTimer(restTime, 'work')
        } else if (phase === 'rest') {
          roundsLeftRef.current -= 1
          if (roundsLeftRef.current <= 0) {
            setPhase('done')
            setRunning(false)
            setTimeLeft(0)
            beep(900, 0.25)
            vibrate([200, 100, 200]) // double buzz for completion
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
          } else {
            setCurrentRound((r) => r + 1)
            setPhase('work')
            vibrate(300)
            runTimer(workTime, 'rest')
          }
        } else {
          setPhase(nextPhase)
        }
      }
    }, 1000)
  }

  const handleStart = () => {
    if (running) return
    startSequence()
  }

  const reset = () => {
    clearInterval(timerRef.current)
    setRunning(false)
    setPhase('idle')
    setTimeLeft(0)
    setCurrentRound(0)
    vibrate(100)
  }

  const formatTime = (s) => {
    if (s == null || s < 0) return '0:00'
    const mm = Math.floor(s / 60)
    const ss = s % 60
    return mm > 0 ? `${mm}:${String(ss).padStart(2, '0')}` : `${ss}s`
  }

  const isPulse = timeLeft <= 3 && timeLeft > 0 && (phase === 'work' || phase === 'rest' || phase === 'starting')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 transition-colors duration-500">
      <div className="w-full max-w-xl bg-white shadow-lg rounded-2xl p-6">
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-2xl font-semibold">Workout Timer</h1>

          <div className="w-full flex justify-around">
            <SlotWheel label="Rounds" value={rounds} setValue={(v)=> setRounds(Math.min(15, Math.max(1, v)))} min={1} max={15} step={1} />
            <SlotWheel label="Work (s)" value={workTime} setValue={(v)=> setWorkTime(Math.min(120, Math.max(15, v)))} min={15} max={120} step={15} unit="s" />
            <SlotWheel label="Rest (s)" value={restTime} setValue={(v)=> setRestTime(Math.min(120, Math.max(5, v)))} min={5} max={120} step={5} unit="s" />
          </div>

          <div className="w-full flex justify-center gap-4">
            <button
              className={`px-6 py-3 rounded-lg text-white font-medium ${running ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 transition-colors duration-300'}`}
              onClick={handleStart}
              disabled={running}
            >Start workout</button>

            <button
              className="px-4 py-3 rounded-lg text-indigo-600 border border-indigo-200 hover:bg-indigo-50 transition-colors duration-300"
              onClick={reset}
            >Reset</button>
          </div>

          <div className="w-full flex flex-col items-center gap-2 mt-2">
            <div className="text-sm text-gray-500 transition-opacity duration-300">{phase === 'idle' ? 'Set your values' : phase === 'starting' ? 'Starting...' : phase === 'work' ? 'WORK' : phase === 'rest' ? 'REST' : 'Done'}</div>

            <div className={`bg-white w-72 rounded-xl shadow p-6 flex flex-col items-center transition-all duration-300 ${isPulse ? 'animate-pulse' : ''}`}>
              <div className="text-xs text-gray-400">{phase === 'work' || phase === 'rest' ? `Round ${currentRound} of ${rounds}` : ''}</div>
              <div className="text-6xl font-bold mt-2 transition-transform duration-200 transform scale-105">{formatTime(timeLeft)}</div>
              <div className="mt-2 text-gray-500">{phase === 'work' ? 'Workout' : phase === 'rest' ? 'Rest' : phase === 'starting' ? 'Get ready' : phase === 'done' ? 'Workout Complete' : ''}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

