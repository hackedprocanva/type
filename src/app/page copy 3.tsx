"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Clock, Target, RotateCcw, Award, Play, Volume2, VolumeX, User, BookOpen, Star, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { courseData } from "../data/lessons";

type Screen = "landing" | "dashboard" | "playing" | "certificate";
type Language = "th" | "en";
type ActiveItem = { type: "lesson" | "exam"; id: string; title: string; text: string };

export default function SuperTypingApp() {
  // Global State
  const [screen, setScreen] = useState<Screen>("landing");
  const [studentName, setStudentName] = useState({ firstName: "", lastName: "" });
  const [lang, setLang] = useState<Language>("th");
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Game State
  const [activeItem, setActiveItem] = useState<ActiveItem | null>(null);
  const [input, setInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [stats, setStats] = useState({ wpm: 0, accuracy: 0, correct: 0, wrong: 0, skipped: 0 });
  
  // Refs for Audio & Input
  const inputRef = useRef<HTMLInputElement>(null);
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const correctSoundRef = useRef<HTMLAudioElement | null>(null);
  const wrongSoundRef = useRef<HTMLAudioElement | null>(null);

  // Initialize Audio
  useEffect(() => {
    if (typeof window !== "undefined") {
      bgMusicRef.current = new Audio("/sounds/bgm.mp3");
      correctSoundRef.current = new Audio("/sounds/correct.mp3");
      wrongSoundRef.current = new Audio("/sounds/wrong.mp3");
      if (bgMusicRef.current) {
        bgMusicRef.current.loop = true;
        bgMusicRef.current.volume = 0.3;
      }
    }
  }, []);

  // Handle Music Toggle
  useEffect(() => {
    if (!bgMusicRef.current) return;
    if (soundEnabled && screen !== "landing") {
      bgMusicRef.current.play().catch(()=>console.log("Audio play blocked by browser"));
    } else {
      bgMusicRef.current.pause();
    }
  }, [soundEnabled, screen]);

  // Timer Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      endGame();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Sound Player Helper
  const playSound = (type: "correct" | "wrong") => {
    if (!soundEnabled) return;
    const sound = type === "correct" ? correctSoundRef.current : wrongSoundRef.current;
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(()=>console.log("SFX blocked"));
    }
  };

  const handleStartLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.firstName && studentName.lastName) {
      setScreen("dashboard");
    }
  };

  const startLevel = (item: ActiveItem) => {
    setActiveItem(item);
    setInput("");
    setTimeLeft(item.type === "lesson" ? 120 : 60); // Lessons get more time
    setIsActive(false);
    setStats({ wpm: 0, accuracy: 0, correct: 0, wrong: 0, skipped: 0 });
    setScreen("playing");
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeItem) return;
    if (!isActive && e.target.value.length > 0) setIsActive(true);
    
    const value = e.target.value;
    const lastCharIndex = value.length - 1;
    
    // Play Sound based on correct/wrong
    if (value.length > input.length) {
      if (value[lastCharIndex] === activeItem.text[lastCharIndex]) {
        playSound("correct");
      } else {
        playSound("wrong");
      }
    }
    
    setInput(value);

    if (value.length >= activeItem.text.length) {
      endGame(value);
    }
  };

  const endGame = (finalInput = input) => {
    if (!activeItem) return;
    setIsActive(false);
    
    let correct = 0;
    let wrong = 0;
    for (let i = 0; i < finalInput.length; i++) {
      if (finalInput[i] === activeItem.text[i]) correct++;
      else wrong++;
    }
    const skipped = activeItem.text.length - finalInput.length;

    const timeSpent = (activeItem.type === "lesson" ? 120 : 60) - timeLeft;
    const timeInMins = timeSpent / 60 || 1;
    const wpm = Math.round((correct / 5) / timeInMins);
    const accuracy = finalInput.length > 0 ? Math.round((correct / finalInput.length) * 100) : 0;

    setStats({ wpm: wpm > 0 ? wpm : 0, accuracy, correct, wrong, skipped });
    
    if (activeItem.type === "exam") {
      confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
      setScreen("certificate");
    } else {
      // If it's just a lesson, go back to dashboard after showing a quick alert (simplified)
      alert(`เก่งมาก! ความแม่นยำ: ${accuracy}% | พิมพ์ผิด: ${wrong} คำ`);
      setScreen("dashboard");
    }
  };

  const renderText = () => {
    if (!activeItem) return null;
    return activeItem.text.split("").map((char, index) => {
      let color = "text-gray-400";
      let bg = "";
      if (index < input.length) {
        if (input[index] === char) {
          color = "text-green-500 font-bold";
        } else {
          color = "text-red-600 font-bold";
          bg = "bg-red-200 rounded";
        }
      } else if (index === input.length) {
        bg = "bg-blue-200 rounded animate-pulse"; // Active cursor
        color = "text-blue-800";
      }
      return <span key={index} className={`text-3xl font-mono tracking-widest transition-all ${color} ${bg}`}>{char}</span>;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 font-sans flex flex-col justify-between selection:bg-pink-300">
      
      {/* Top Navigation */}
      <header className="p-4 flex justify-between items-center max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="bg-white p-2 rounded-full shadow-md"><Sparkles className="text-yellow-400" /></div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500">SuperType!</h1>
        </div>
        <div className="flex items-center gap-4">
          {screen !== "landing" && (
            <div className="text-sm font-bold text-purple-700 bg-white px-4 py-2 rounded-full shadow-sm flex items-center gap-2">
              <User size={16} /> {studentName.firstName} {studentName.lastName}
            </div>
          )}
          <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-2 bg-white rounded-full shadow-sm hover:scale-110 transition-transform">
            {soundEnabled ? <Volume2 className="text-green-500"/> : <VolumeX className="text-gray-400"/>}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 flex-1 w-full flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          
          {/* 1. Landing Screen */}
          {screen === "landing" && (
            <motion.div key="landing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-lg text-center border-8 border-white outline outline-4 outline-pink-200">
              <div className="text-8xl mb-6">⌨️</div>
              <h2 className="text-4xl font-extrabold text-gray-800 mb-2">ยินดีต้อนรับสู่</h2>
              <h2 className="text-3xl font-extrabold text-pink-500 mb-8">ห้องเรียนพิมพ์สัมผัส</h2>
              <form onSubmit={handleStartLogin} className="space-y-4">
                <input required type="text" placeholder="ชื่อจริง (First Name)" value={studentName.firstName} onChange={(e) => setStudentName({...studentName, firstName: e.target.value})} className="w-full text-center p-4 rounded-2xl border-2 border-purple-100 bg-purple-50 focus:border-purple-400 focus:outline-none text-xl font-medium text-gray-700 placeholder-gray-400" />
                <input required type="text" placeholder="นามสกุล (Last Name)" value={studentName.lastName} onChange={(e) => setStudentName({...studentName, lastName: e.target.value})} className="w-full text-center p-4 rounded-2xl border-2 border-purple-100 bg-purple-50 focus:border-purple-400 focus:outline-none text-xl font-medium text-gray-700 placeholder-gray-400" />
                <button type="submit" className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-black text-2xl py-4 rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition-all flex justify-center items-center gap-2">
                  <Play fill="currentColor" /> เริ่มเรียนเลย!
                </button>
              </form>
            </motion.div>
          )}

          {/* 2. Dashboard (Course Selection) */}
          {screen === "dashboard" && (
            <motion.div key="dashboard" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
              <div className="flex justify-center gap-4 mb-8">
                <button onClick={() => setLang("th")} className={`px-8 py-3 rounded-full font-bold text-lg transition-all ${lang === "th" ? "bg-blue-500 text-white shadow-lg scale-105" : "bg-white text-gray-500 hover:bg-gray-50"}`}>🇹🇭 ภาษาไทย</button>
                <button onClick={() => setLang("en")} className={`px-8 py-3 rounded-full font-bold text-lg transition-all ${lang === "en" ? "bg-red-500 text-white shadow-lg scale-105" : "bg-white text-gray-500 hover:bg-gray-50"}`}>🇬🇧 English</button>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Lessons Column */}
                <div className="bg-white p-8 rounded-3xl shadow-xl border-t-8 border-t-blue-400">
                  <h3 className="text-2xl font-extrabold text-gray-800 mb-6 flex items-center gap-2"><BookOpen className="text-blue-500"/> บทเรียน (Lessons)</h3>
                  <div className="space-y-4">
                    {courseData[lang].lessons.map((lesson) => (
                      <button key={lesson.id} onClick={() => startLevel({ type: "lesson", ...lesson })} className="w-full text-left p-4 rounded-2xl border-2 border-gray-100 hover:border-blue-300 hover:bg-blue-50 transition-all group flex justify-between items-center">
                        <span className="font-bold text-gray-700 group-hover:text-blue-600">{lesson.title}</span>
                        <Play className="text-gray-300 group-hover:text-blue-500" size={20}/>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exams Column */}
                <div className="bg-white p-8 rounded-3xl shadow-xl border-t-8 border-t-pink-400">
                  <h3 className="text-2xl font-extrabold text-gray-800 mb-6 flex items-center gap-2"><Trophy className="text-pink-500"/> ทดสอบรับเกียรติบัตร (Exams)</h3>
                  <div className="space-y-4">
                    {courseData[lang].exams.map((exam) => (
                      <button key={exam.id} onClick={() => startLevel({ type: "exam", ...exam })} className="w-full text-left p-4 rounded-2xl border-2 border-gray-100 hover:border-pink-300 hover:bg-pink-50 transition-all group flex justify-between items-center">
                        <span className="font-bold text-gray-700 group-hover:text-pink-600">{exam.title}</span>
                        <Star className="text-gray-300 group-hover:text-pink-500" size={20}/>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 3. Playing Screen */}
          {screen === "playing" && activeItem && (
            <motion.div key="playing" initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-4xl bg-white p-8 rounded-3xl shadow-2xl border-4 border-indigo-100 relative">
               <button onClick={() => setScreen("dashboard")} className="absolute -top-4 -right-4 bg-red-500 text-white p-2 rounded-full shadow-lg hover:scale-110">
                 <RotateCcw size={24} />
               </button>
               
               <div className="flex justify-between items-end mb-6 border-b-2 border-gray-100 pb-4">
                  <div>
                    <span className="text-indigo-500 font-bold uppercase tracking-widest text-sm">{activeItem.type === "lesson" ? "โหมดฝึกซ้อม" : "โหมดสอบ"}</span>
                    <h2 className="text-3xl font-black text-gray-800">{activeItem.title}</h2>
                  </div>
                  <div className="flex items-center gap-2 bg-yellow-100 px-6 py-3 rounded-2xl text-yellow-700 font-black text-2xl shadow-inner">
                    <Clock /> {timeLeft} วิ
                  </div>
               </div>

               <div className="bg-gray-50 p-8 rounded-2xl mb-8 min-h-[160px] leading-[3rem] shadow-inner text-center break-words cursor-pointer" onClick={() => inputRef.current?.focus()}>
                 {renderText()}
               </div>

               <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={handleInput}
                  disabled={timeLeft === 0}
                  className="w-full bg-white border-4 border-indigo-200 p-6 rounded-2xl text-2xl text-gray-700 focus:outline-none focus:border-indigo-500 transition-colors shadow-sm font-mono text-center"
                  placeholder="คลิกที่นี่แล้วเริ่มพิมพ์..."
                  autoFocus
                  autoComplete="off"
                />
            </motion.div>
          )}

          {/* 4. Certificate Screen */}
          {screen === "certificate" && (
            <motion.div key="certificate" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white p-12 rounded-[2rem] shadow-2xl border-[16px] border-double border-yellow-400 w-full max-w-4xl text-center relative">
              <div className="absolute top-4 right-4 text-gray-200"><Award size={120}/></div>
              
              <Trophy className="w-32 h-32 text-yellow-500 mx-auto mb-6 drop-shadow-lg" />
              <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-pink-600 mb-2">เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า</h1>
              
              <h2 className="text-6xl font-bold text-indigo-700 my-8 border-b-4 border-indigo-100 pb-4 inline-block">
                {studentName.firstName} {studentName.lastName}
              </h2>
              
              <p className="text-2xl text-gray-600 font-medium mb-10">
                ได้ผ่านการทดสอบ <strong className="text-pink-500">{activeItem?.title}</strong> ด้วยผลคะแนนยอดเยี่ยม
              </p>
              
              <div className="grid grid-cols-4 gap-4 mb-10">
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 font-bold mb-1">ความเร็ว (WPM)</div>
                  <div className="text-4xl font-black text-blue-600">{stats.wpm}</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 font-bold mb-1">ความแม่นยำ</div>
                  <div className="text-4xl font-black text-green-500">{stats.accuracy}%</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 font-bold mb-1">พิมพ์ถูก</div>
                  <div className="text-4xl font-black text-indigo-500">{stats.correct}</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 font-bold mb-1">พิมพ์ผิด</div>
                  <div className="text-4xl font-black text-red-500">{stats.wrong}</div>
                </div>
              </div>
              
              <button onClick={() => setScreen("dashboard")} className="bg-gray-800 text-white px-10 py-4 rounded-full font-bold text-xl shadow-lg hover:bg-gray-700 transition-colors">
                กลับสู่หน้าหลัก
              </button>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      <footer className="text-center py-6 text-sm font-medium text-gray-500 bg-white/50 backdrop-blur-sm">
        <p>ออกแบบและพัฒนาระบบโดย</p>
        <p className="mb-1"><a href="https://www.facebook.com/suebsing" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-pink-500 font-bold transition-colors">ครูโต้ง | hAcKEdpRO | Pongwattana Suebsing</a></p>
        <p>Version 2.0 &copy; 2026-2027 All Rights Reserved</p>
      </footer>
    </div>
  );
}