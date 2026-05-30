"use client";

/* * -------------------------------------------------------------
  * Typing Practice Game V1.0
  * Features: TH/EN, Difficulty Levels, Cute Animations, Certificate, Stats
  * Developer: ครูโต้ง | hAcKEdpRO | Pongwattana Suebsing
  * -------------------------------------------------------------
*/

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Clock, Target, RotateCcw, Award } from "lucide-react";
import confetti from "canvas-confetti";
import { wordLists } from "../data/words";

type Language = "th" | "en";
type Difficulty = "easy" | "medium" | "hard";

export default function TypingGame() {
  const [lang, setLang] = useState<Language>("th");
  const [diff, setDiff] = useState<Difficulty>("easy");
  const [text, setText] = useState("");
  const [input, setInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [stats, setStats] = useState({ wpm: 0, accuracy: 0, mistakes: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    resetGame();
  }, [lang, diff]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      endGame();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const resetGame = () => {
    setText(wordLists[lang][diff]);
    setInput("");
    setTimeLeft(diff === "easy" ? 30 : diff === "medium" ? 45 : 60);
    setIsActive(false);
    setIsFinished(false);
    setStats({ wpm: 0, accuracy: 0, mistakes: 0 });
    if (inputRef.current) inputRef.current.focus();
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isActive && e.target.value.length > 0) setIsActive(true);
    const value = e.target.value;
    setInput(value);

    // Auto end if finished typing all text
    if (value.length >= text.length) {
      endGame(value);
    }
  };

  const endGame = (finalInput = input) => {
    setIsActive(false);
    setIsFinished(true);
    
    let correctChars = 0;
    let errors = 0;
    for (let i = 0; i < finalInput.length; i++) {
      if (finalInput[i] === text[i]) correctChars++;
      else errors++;
    }

    const timeSpent = (diff === "easy" ? 30 : diff === "medium" ? 45 : 60) - timeLeft;
    const timeInMins = timeSpent / 60 || 1;
    const wordsTyped = correctChars / 5;
    const wpm = Math.round(wordsTyped / timeInMins);
    const accuracy = finalInput.length > 0 ? Math.round((correctChars / finalInput.length) * 100) : 0;

    setStats({ wpm: wpm > 0 ? wpm : 0, accuracy, mistakes: errors });
    triggerConfetti();
  };

  const triggerConfetti = () => {
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#ffb6c1', '#add8e6', '#fffacd'] });
  };

  const renderText = () => {
    return text.split("").map((char, index) => {
      let color = "text-gray-400";
      if (index < input.length) {
        color = input[index] === char ? "text-green-500" : "text-red-500 bg-red-100 rounded";
      }
      return <span key={index} className={`text-2xl font-medium transition-colors ${color}`}>{char}</span>;
    });
  };

  return (
    <div className="min-h-screen bg-[#f8faff] font-sans flex flex-col justify-between selection:bg-pink-200">
      <main className="max-w-4xl mx-auto p-6 flex-1 w-full flex flex-col items-center pt-10">
        
        {/* Header Options */}
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex gap-4 mb-8">
          <select value={lang} onChange={(e) => setLang(e.target.value as Language)} className="bg-white border-2 border-pink-200 rounded-full px-6 py-2 text-pink-500 font-bold focus:outline-none focus:ring-4 focus:ring-pink-100 cursor-pointer shadow-sm">
            <option value="th">🇹🇭 ภาษาไทย</option>
            <option value="en">🇬🇧 English</option>
          </select>
          <select value={diff} onChange={(e) => setDiff(e.target.value as Difficulty)} className="bg-white border-2 border-blue-200 rounded-full px-6 py-2 text-blue-500 font-bold focus:outline-none focus:ring-4 focus:ring-blue-100 cursor-pointer shadow-sm">
            <option value="easy">🌟 ง่าย (Easy)</option>
            <option value="medium">🚀 ปานกลาง (Medium)</option>
            <option value="hard">🔥 ยาก (Hard)</option>
          </select>
        </motion.div>

        {/* Game Area */}
        {!isFinished ? (
          <motion.div layout className="bg-white p-8 rounded-3xl shadow-xl w-full border-4 border-yellow-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gray-100">
              <motion.div 
                className="h-full bg-gradient-to-r from-pink-400 to-yellow-400" 
                initial={{ width: "100%" }} 
                animate={{ width: `${(timeLeft / (diff === "easy" ? 30 : diff === "medium" ? 45 : 60)) * 100}%` }} 
                transition={{ duration: 1, ease: "linear" }}
              />
            </div>
            
            <div className="flex justify-between items-center mb-6 mt-4">
              <div className="flex items-center gap-2 text-gray-500 font-semibold bg-gray-50 px-4 py-2 rounded-2xl">
                <Clock className="w-5 h-5 text-yellow-500" />
                <span className="text-xl">{timeLeft} วินาที</span>
              </div>
              <button onClick={resetGame} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 transition-colors">
                <RotateCcw className="w-6 h-6" />
              </button>
            </div>

            <div className="bg-gray-50 p-6 rounded-2xl mb-6 min-h-[120px] leading-relaxed tracking-wide shadow-inner" onClick={() => inputRef.current?.focus()}>
              {renderText()}
            </div>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={handleInput}
              disabled={timeLeft === 0}
              className="w-full bg-white border-4 border-blue-100 p-4 rounded-2xl text-xl text-gray-700 focus:outline-none focus:border-blue-300 transition-colors shadow-sm"
              placeholder="เริ่มพิมพ์ที่นี่..."
              autoFocus
            />
          </motion.div>
        ) : (
          /* Certificate Result Area */
          <AnimatePresence>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }}
              className="bg-gradient-to-br from-yellow-50 to-orange-50 p-10 rounded-[2rem] shadow-2xl border-8 border-yellow-200 w-full text-center relative overflow-hidden"
            >
              <div className="absolute top-4 left-4 text-yellow-400 opacity-20"><Award size={100}/></div>
              <div className="absolute bottom-4 right-4 text-yellow-400 opacity-20"><Award size={100}/></div>
              
              <Trophy className="w-24 h-24 text-yellow-500 mx-auto mb-4 drop-shadow-md" />
              <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-pink-500 mb-2">
                เกียรติบัตรคนเก่ง!
              </h2>
              <p className="text-gray-500 text-lg mb-8 font-medium">ยอดเยี่ยมมาก คุณผ่านระดับ {diff === "easy" ? "ง่าย" : diff === "medium" ? "ปานกลาง" : "ยาก"} แล้ว 🎉</p>
              
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-pink-100">
                  <div className="text-pink-500 text-sm font-bold mb-1 uppercase tracking-wider">ความเร็ว (WPM)</div>
                  <div className="text-4xl font-black text-gray-700">{stats.wpm}</div>
                </div>
                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-blue-100">
                  <div className="text-blue-500 text-sm font-bold mb-1 uppercase tracking-wider">ความแม่นยำ</div>
                  <div className="text-4xl font-black text-gray-700">{stats.accuracy}%</div>
                </div>
                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-red-100">
                  <div className="text-red-400 text-sm font-bold mb-1 uppercase tracking-wider">พิมพ์ผิด</div>
                  <div className="text-4xl font-black text-gray-700">{stats.mistakes}</div>
                </div>
              </div>
              
              <button 
                onClick={resetGame} 
                className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all"
              >
                เล่นอีกครั้งเลย! 🚀
              </button>
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Required Footer */}
      <footer className="text-center py-8 text-sm font-medium text-gray-500">
        <p className="mb-1">ออกแบบและพัฒนาระบบโดย</p>
        <p className="mb-1">
          <a 
            href="https://www.facebook.com/suebsing" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-indigo-500 hover:text-pink-500 transition-colors hover:underline"
          >
            ครูโต้ง | hAcKEdpRO | Pongwattana Suebsing
          </a>
        </p>
        <p>Version 1.0 &copy; 2026-2027 All Rights Reserved</p>
      </footer>
    </div>
  );
}