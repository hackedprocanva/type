"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Clock, RotateCcw, Award, Play, Volume2, VolumeX, User, BookOpen, Star, Sparkles, CheckCircle2, Download } from "lucide-react";
import confetti from "canvas-confetti";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf"; // แก้ไขการ Import ตรงนี้
import { courseData } from "../data/lessons";

type Screen = "landing" | "dashboard" | "playing" | "certificate";
type Language = "th" | "en";
type ActiveItem = { type: "lesson" | "exam"; id: string; title: string; text: string };

const getRank = (completedCount: number) => {
  if (completedCount === 0) return { name: "เต่าน้อย (เริ่มต้น)", icon: "🐢", color: "text-green-500", progress: 5 };
  if (completedCount <= 3) return { name: "กระต่าย (กำลังพัฒนา)", icon: "🐇", color: "text-pink-500", progress: 20 };
  if (completedCount <= 6) return { name: "ม้าเร็ว (ว่องไว)", icon: "🐎", color: "text-orange-500", progress: 40 };
  if (completedCount <= 10) return { name: "เสือชีตาห์ (นักล่าแป้นพิมพ์)", icon: "🐆", color: "text-yellow-500", progress: 60 };
  if (completedCount <= 15) return { name: "รถไฟด่วน (ทะลุขีดจำกัด)", icon: "🚂", color: "text-blue-500", progress: 80 };
  if (completedCount <= 20) return { name: "เครื่องบิน (เหนือเมฆ)", icon: "✈️", color: "text-indigo-500", progress: 90 };
  return { name: "จรวดอวกาศ (ปรมาจารย์)", icon: "🚀", color: "text-purple-600", progress: 100 };
};

export default function SuperTypingApp() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [studentName, setStudentName] = useState({ firstName: "", lastName: "" });
  const [lang, setLang] = useState<Language>("th");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false); // เพิ่ม State เช็คตอนโหลด
  
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  
  const [activeItem, setActiveItem] = useState<ActiveItem | null>(null);
  const [input, setInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [stats, setStats] = useState({ wpm: 0, accuracy: 0, correct: 0, wrong: 0, skipped: 0 });
  
  const inputRef = useRef<HTMLInputElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const correctSoundRef = useRef<HTMLAudioElement | null>(null);
  const wrongSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      bgMusicRef.current = new Audio("/sounds/bgm.mp3");
      correctSoundRef.current = new Audio("/sounds/correct.mp3");
      wrongSoundRef.current = new Audio("/sounds/wrong.mp3");
      if (bgMusicRef.current) { bgMusicRef.current.loop = true; bgMusicRef.current.volume = 0.3; }
    }
  }, []);

  useEffect(() => {
    if (!bgMusicRef.current) return;
    if (soundEnabled && screen !== "landing") {
      bgMusicRef.current.play().catch(()=>console.log("Audio play blocked"));
    } else { bgMusicRef.current.pause(); }
  }, [soundEnabled, screen]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      endGame();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const playSound = (type: "correct" | "wrong") => {
    if (!soundEnabled) return;
    const sound = type === "correct" ? correctSoundRef.current : wrongSoundRef.current;
    if (sound) { sound.currentTime = 0; sound.play().catch(()=>{}); }
  };

  const handleStartLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.firstName && studentName.lastName) {
      const storageKey = `typing_save_${studentName.firstName}_${studentName.lastName}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) setCompletedLessons(JSON.parse(savedData));
      else setCompletedLessons([]);
      setScreen("dashboard");
    }
  };

  const startLevel = (item: ActiveItem) => {
    setActiveItem(item);
    setInput("");
    setTimeLeft(item.type === "lesson" ? 120 : 60);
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
    
    if (value.length > input.length) {
      if (value[lastCharIndex] === activeItem.text[lastCharIndex]) playSound("correct");
      else playSound("wrong");
    }
    
    setInput(value);
    if (value.length >= activeItem.text.length) endGame(value);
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
    
    if (activeItem.type === "lesson" && accuracy >= 70 && !completedLessons.includes(activeItem.id)) {
      const newCompleted = [...completedLessons, activeItem.id];
      setCompletedLessons(newCompleted);
      const storageKey = `typing_save_${studentName.firstName}_${studentName.lastName}`;
      localStorage.setItem(storageKey, JSON.stringify(newCompleted));
    }

    if (activeItem.type === "exam") {
      confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
      setScreen("certificate");
    } else {
      if (accuracy >= 70) alert(`เก่งมาก! ความแม่นยำ: ${accuracy}% \nบทเรียนนี้ถูกบันทึกแล้ว!`);
      else alert(`ความแม่นยำของคุณคือ ${accuracy}% \n(ต้องได้มากกว่า 70% ถึงจะผ่านบทเรียนนี้นะ พยายามใหม่!)`);
      setScreen("dashboard");
    }
  };

  const downloadPDF = async () => {
    const element = certificateRef.current;
    if (!element) return;

    try {
      setIsDownloading(true); // ปิดปุ่มกันกดซ้ำ
      
      // หน่วงเวลาเล็กน้อยให้แอนิเมชันนิ่งก่อนถ่ายภาพ
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      const canvas = await html2canvas(element, { 
        scale: 2, // ปรับ Scale ลงนิดนึงเพื่อลดภาระหน่วยความจำ
        useCORS: true, 
        backgroundColor: '#ffffff' 
      });
      
      const imgData = canvas.toDataURL("image/jpeg", 1.0);
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      
      pdf.addImage(imgData, "JPEG", 0, 0, 297, 210);
      pdf.save(`Certificate_${studentName.firstName}.pdf`);
      
    } catch (error) {
      console.error("PDF generation error:", error);
      alert("เกิดข้อผิดพลาด: เบราว์เซอร์ของคุณอาจไม่รองรับ หรือหน่วยความจำไม่พอครับ");
    } finally {
      setIsDownloading(false);
    }
  };

  const renderText = () => {
    if (!activeItem) return null;
    return activeItem.text.split("").map((char, index) => {
      let color = "text-gray-400";
      let bg = "";
      if (index < input.length) {
        if (input[index] === char) color = "text-green-500 font-bold";
        else { color = "text-red-600 font-bold"; bg = "bg-red-200 rounded"; }
      } else if (index === input.length) {
        bg = "bg-blue-200 rounded animate-pulse";
        color = "text-blue-800";
      }
      return <span key={index} className={`text-3xl font-mono tracking-widest transition-all ${color} ${bg}`}>{char}</span>;
    });
  };

  const currentRank = getRank(completedLessons.length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 font-sans flex flex-col justify-between selection:bg-pink-300">
      
      <header className="p-4 flex justify-between items-center max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="bg-white p-2 rounded-full shadow-md"><Sparkles className="text-yellow-400" /></div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500">ครูโต้งฝึกพิมพ์สัมผัส!</h1>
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
          
          {screen === "landing" && (
            <motion.div key="landing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-lg text-center border-8 border-white outline outline-4 outline-pink-200">
              <div className="text-8xl mb-6">⌨️</div>
              <h2 className="text-4xl font-extrabold text-gray-800 mb-2">เข้าสู่ระบบ</h2>
              <p className="text-gray-500 mb-6 font-medium">พิมพ์ชื่อเดิมเพื่อโหลดประวัติการเรียน!</p>
              <form onSubmit={handleStartLogin} className="space-y-4">
                <input required type="text" placeholder="ชื่อจริง (First Name)" value={studentName.firstName} onChange={(e) => setStudentName({...studentName, firstName: e.target.value})} className="w-full text-center p-4 rounded-2xl border-2 border-purple-100 bg-purple-50 focus:border-purple-400 focus:outline-none text-xl font-medium text-gray-700 placeholder-gray-400" />
                <input required type="text" placeholder="นามสกุล (Last Name)" value={studentName.lastName} onChange={(e) => setStudentName({...studentName, lastName: e.target.value})} className="w-full text-center p-4 rounded-2xl border-2 border-purple-100 bg-purple-50 focus:border-purple-400 focus:outline-none text-xl font-medium text-gray-700 placeholder-gray-400" />
                <button type="submit" className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-black text-2xl py-4 rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition-all flex justify-center items-center gap-2">
                  <Play fill="currentColor" /> เข้าห้องเรียน
                </button>
              </form>
            </motion.div>
          )}

          {screen === "dashboard" && (
            <motion.div key="dashboard" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
              <div className="bg-white p-6 rounded-3xl shadow-lg mb-8 flex flex-col md:flex-row items-center gap-6 border-4 border-indigo-50">
                <div className="text-7xl animate-bounce">{currentRank.icon}</div>
                <div className="flex-1 w-full text-center md:text-left">
                  <h3 className="text-lg text-gray-500 font-bold mb-1">ระดับนักพิมพ์ของคุณ</h3>
                  <h2 className={`text-3xl font-black mb-4 ${currentRank.color}`}>{currentRank.name}</h2>
                  <div className="w-full bg-gray-100 h-4 rounded-full overflow-hidden shadow-inner">
                    <motion.div 
                      className={`h-full bg-gradient-to-r from-green-400 to-blue-500`}
                      initial={{ width: 0 }}
                      animate={{ width: `${currentRank.progress}%` }}
                      transition={{ duration: 1 }}
                    />
                  </div>
                  <p className="text-sm font-bold text-gray-400 mt-2 text-right">ผ่านแล้ว {completedLessons.length} บทเรียน</p>
                </div>
              </div>

              <div className="flex justify-center gap-4 mb-6">
                <button onClick={() => setLang("th")} className={`px-8 py-3 rounded-full font-bold text-lg transition-all ${lang === "th" ? "bg-blue-500 text-white shadow-lg scale-105" : "bg-white text-gray-500 hover:bg-gray-50"}`}>🇹🇭 ภาษาไทย</button>
                <button onClick={() => setLang("en")} className={`px-8 py-3 rounded-full font-bold text-lg transition-all ${lang === "en" ? "bg-red-500 text-white shadow-lg scale-105" : "bg-white text-gray-500 hover:bg-gray-50"}`}>🇬🇧 English</button>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-3xl shadow-xl border-t-8 border-t-blue-400">
                  <h3 className="text-2xl font-extrabold text-gray-800 mb-6 flex items-center gap-2"><BookOpen className="text-blue-500"/> บทเรียนฝึกพิมพ์</h3>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {courseData[lang].lessons.map((lesson) => {
                      const isCompleted = completedLessons.includes(lesson.id);
                      return (
                        <button key={lesson.id} onClick={() => startLevel({ type: "lesson", ...lesson })} className={`w-full text-left p-4 rounded-2xl border-2 transition-all group flex justify-between items-center ${isCompleted ? 'bg-green-50 border-green-200 hover:border-green-400' : 'bg-white border-gray-100 hover:border-blue-300 hover:bg-blue-50'}`}>
                          <span className={`font-bold ${isCompleted ? 'text-green-700' : 'text-gray-700 group-hover:text-blue-600'}`}>{lesson.title}</span>
                          {isCompleted ? <CheckCircle2 className="text-green-500" size={24}/> : <Play className="text-gray-300 group-hover:text-blue-500" size={20}/>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-xl border-t-8 border-t-pink-400">
                  <h3 className="text-2xl font-extrabold text-gray-800 mb-6 flex items-center gap-2"><Trophy className="text-pink-500"/> สอบรับเกียรติบัตร</h3>
                  <div className="space-y-3">
                    {courseData[lang].exams.map((exam) => (
                      <button key={exam.id} onClick={() => startLevel({ type: "exam", ...exam })} className="w-full text-left p-4 rounded-2xl border-2 border-gray-100 hover:border-pink-300 hover:bg-pink-50 transition-all group flex justify-between items-center bg-white">
                        <span className="font-bold text-gray-700 group-hover:text-pink-600">{exam.title}</span>
                        <Star className="text-gray-300 group-hover:text-pink-500" size={20}/>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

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

               <input ref={inputRef} type="text" value={input} onChange={handleInput} disabled={timeLeft === 0} className="w-full bg-white border-4 border-indigo-200 p-6 rounded-2xl text-2xl text-gray-700 focus:outline-none focus:border-indigo-500 transition-colors shadow-sm font-mono text-center" placeholder="คลิกที่นี่แล้วเริ่มพิมพ์..." autoFocus autoComplete="off" />
            </motion.div>
          )}

          {screen === "certificate" && (
            <motion.div key="certificate" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center w-full">
              
              <div 
                ref={certificateRef} 
                className="bg-white p-12 w-full max-w-4xl aspect-[1.414] relative flex flex-col justify-center items-center text-center shadow-2xl border-[16px] border-double border-yellow-400 overflow-hidden bg-gradient-to-br from-white to-yellow-50"
              >
                <div className="absolute top-8 right-8 text-yellow-400 opacity-20"><Award size={150}/></div>
                <div className="absolute bottom-8 left-8 text-yellow-400 opacity-20"><Trophy size={150}/></div>
                
                <Trophy className="w-28 h-28 text-yellow-500 mx-auto mb-6 drop-shadow-md z-10" />
                <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-pink-600 mb-2 z-10">
                  เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า
                </h1>
                
                <h2 className="text-5xl md:text-6xl font-bold text-indigo-700 my-8 border-b-4 border-indigo-100 pb-4 inline-block z-10">
                  {studentName.firstName} {studentName.lastName}
                </h2>
                
                <p className="text-xl md:text-2xl text-gray-600 font-medium mb-10 z-10">
                  ได้ผ่านการทดสอบ <strong className="text-pink-500">{activeItem?.title}</strong> ด้วยผลคะแนนยอดเยี่ยม
                </p>
                
                {/* เอา backdrop-blur ออกจากกล่องพวกนี้แล้วครับ */}
                <div className="grid grid-cols-4 gap-4 mb-4 w-full px-8 z-10">
                  <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-sm">
                    <div className="text-gray-500 font-bold mb-1 text-sm">ความเร็ว (WPM)</div>
                    <div className="text-3xl font-black text-blue-600">{stats.wpm}</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-sm">
                    <div className="text-gray-500 font-bold mb-1 text-sm">ความแม่นยำ</div>
                    <div className="text-3xl font-black text-green-500">{stats.accuracy}%</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-sm">
                    <div className="text-gray-500 font-bold mb-1 text-sm">พิมพ์ถูก</div>
                    <div className="text-3xl font-black text-indigo-500">{stats.correct}</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-sm">
                    <div className="text-gray-500 font-bold mb-1 text-sm">พิมพ์ผิด</div>
                    <div className="text-3xl font-black text-red-500">{stats.wrong}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 mt-8">
                <button 
                  onClick={downloadPDF} 
                  disabled={isDownloading}
                  className={`bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg transition-all flex items-center gap-2 ${isDownloading ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-xl hover:scale-105'}`}
                >
                  {isDownloading ? "กำลังสร้าง PDF..." : <><Download size={24} /> ดาวน์โหลด PDF (A4)</>}
                </button>
                <button 
                  onClick={() => setScreen("dashboard")} 
                  className="bg-white text-gray-700 border-2 border-gray-200 px-8 py-4 rounded-full font-bold text-lg shadow-sm hover:bg-gray-50 transition-colors"
                >
                  กลับสู่หน้าหลัก
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      <footer className="text-center py-6 text-sm font-medium text-gray-500 bg-white/50 backdrop-blur-sm">
        <p>ออกแบบและพัฒนาระบบโดย</p>
        <p className="mb-1"><a href="https://www.facebook.com/suebsing" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-pink-500 font-bold transition-colors">ครูโต้ง | hAcKEdpRO | Pongwattana Suebsing</a></p>
        <p>Version 3.0 &copy; 2026-2027 All Rights Reserved</p>
      </footer>
    </div>
  );
}