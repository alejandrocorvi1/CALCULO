import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Settings as SettingsIcon, 
  RefreshCw, 
  ChevronLeft, 
  CheckCircle2, 
  XCircle,
  Hash,
  Layers,
  Plus,
  Minus,
  Brain,
  Timer
} from 'lucide-react';

// --- Types ---

type DifficultyMode = 'easy' | 'normal' | 'hard';
type OperationType = 'sum' | 'sub' | 'mixed';
type GameState = 'setup' | 'playing' | 'input' | 'result';

interface GameSettings {
  numOperations: number; // How many numbers in the sequence
  numDigits: 1 | 2 | 3;
  operationType: OperationType;
  difficulty: DifficultyMode;
  speed: number; // Seconds per number
}

interface CalculationStep {
  number: number;
  operation: '+' | '-';
}

// --- Constants ---

const DEFAULT_SETTINGS: GameSettings = {
  numOperations: 5,
  numDigits: 1,
  operationType: 'mixed',
  difficulty: 'normal',
  speed: 2,
};

// --- Helper Functions ---

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const generateNumber = (digits: number, difficulty: DifficultyMode): number => {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  
  let num = getRandomInt(min, max);

  if (difficulty === 'easy') {
    // Favor numbers ending in 0 or 5
    if (Math.random() > 0.3) {
      const base = Math.floor(num / 5) * 5;
      num = base < min ? base + 5 : base;
    }
  } else if (difficulty === 'hard') {
    // Favor numbers with "harder" digits (7, 8, 9)
    if (Math.random() > 0.5) {
      const sNum = num.toString().split('');
      const hardChars = ['7', '8', '9'];
      const newNum = sNum.map(d => Math.random() > 0.4 ? hardChars[getRandomInt(0, 2)] : d).join('');
      num = parseInt(newNum);
      if (num < min) num = min + getRandomInt(0, 10);
      if (num > max) num = max - getRandomInt(0, 10);
    }
  }
  
  return num;
};

const generateSequence = (settings: GameSettings): CalculationStep[] => {
  const sequence: CalculationStep[] = [];
  let currentTotal = 0;

  for (let i = 0; i < settings.numOperations; i++) {
    let op: '+' | '-' = '+';
    if (i === 0) {
      op = '+';
    } else {
      if (settings.operationType === 'sum') op = '+';
      else if (settings.operationType === 'sub') op = '-';
      else op = Math.random() > 0.5 ? '+' : '-';
    }

    let num = generateNumber(settings.numDigits, settings.difficulty);

    // Ensure we don't go below zero if possible (optional but usually better for mental math games)
    if (op === '-' && currentTotal - num < 0) {
      // If subtracting would go below zero, either flip to plus or adjust number
      if (settings.operationType === 'mixed' || settings.operationType === 'sum') {
        op = '+';
      } else {
        // If forced subtraction, limit the number
        num = getRandomInt(1, Math.max(1, currentTotal));
      }
    }

    sequence.push({ number: num, operation: op });
    currentTotal = op === '+' ? currentTotal + num : currentTotal - num;
  }

  return sequence;
};

// --- Components ---

export default function App() {
  const [gameState, setGameState] = useState<GameState>('setup');
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [sequence, setSequence] = useState<CalculationStep[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [userInput, setUserInput] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState(0);
  const [result, setResult] = useState<{ isCorrect: boolean; userValue: number; correctValue: number } | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startGame = () => {
    const newSequence = generateSequence(settings);
    const total = newSequence.reduce((acc, step) => {
      return step.operation === '+' ? acc + step.number : acc - step.number;
    }, 0);

    setSequence(newSequence);
    setCorrectAnswer(total);
    setCurrentIndex(0);
    setGameState('playing');
    setUserInput('');
  };

  useEffect(() => {
    if (gameState === 'playing' && currentIndex >= 0 && currentIndex < sequence.length) {
      timerRef.current = setTimeout(() => {
        if (currentIndex < sequence.length - 1) {
          setCurrentIndex(prev => prev + 1);
        } else {
          setGameState('input');
        }
      }, settings.speed * 1000);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameState, currentIndex, sequence.length, settings.speed]);

  const checkAnswer = () => {
    const userNum = parseInt(userInput);
    if (isNaN(userNum)) return;
    const isCorrect = userNum === correctAnswer;
    setResult({ isCorrect, userValue: userNum, correctValue: correctAnswer });
    setGameState('result');
  };

  const handleRestart = () => {
    setGameState('setup');
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-[#1A1A1A] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-[#E5E5E5]">
        
        {/* Header */}
        <header className="p-6 border-bottom border-[#E5E5E5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#1A1A1A] rounded-xl text-white">
              <Brain size={20} />
            </div>
            <h1 className="font-bold text-lg tracking-tight">Mente Ágil</h1>
          </div>
          {gameState !== 'setup' && (
            <button 
              onClick={handleRestart}
              className="p-2 hover:bg-[#F5F5F5] rounded-full transition-colors"
            >
              <RefreshCw size={20} className="text-[#6B7280]" />
            </button>
          )}
        </header>

        <main className="p-8 min-h-[400px] flex flex-col">
          <AnimatePresence mode="wait">
            
            {/* Setup Screen */}
            {gameState === 'setup' && (
              <motion.div 
                key="setup"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 flex-1"
              >
                <div className="space-y-4">
                  <label className="flex flex-col gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] flex items-center gap-2">
                      <Layers size={14} /> Cantidad de Números ({settings.numOperations})
                    </span>
                    <input 
                      type="range" min="2" max="20" step="1"
                      value={settings.numOperations}
                      onChange={(e) => setSettings({...settings, numOperations: parseInt(e.target.value)})}
                      className="w-full accent-[#1A1A1A] h-2 bg-[#F5F5F5] rounded-lg cursor-pointer"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] flex items-center gap-2">
                        <Hash size={14} /> Cifras
                      </span>
                      <div className="flex gap-2">
                        {[1, 2, 3].map(d => (
                          <button
                            key={d}
                            onClick={() => setSettings({...settings, numDigits: d as 1|2|3})}
                            className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${
                              settings.numDigits === d 
                                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' 
                                : 'bg-white text-[#1A1A1A] border-[#E5E5E5] hover:border-[#1A1A1A]'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] flex items-center gap-2">
                        <Timer size={14} /> Vel (s)
                      </span>
                      <input 
                        type="number" step="0.5" min="0.5" max="10"
                        value={settings.speed}
                        onChange={(e) => setSettings({...settings, speed: parseFloat(e.target.value)})}
                        className="w-full px-3 py-2 rounded-xl border border-[#E5E5E5] focus:outline-none focus:ring-2 focus:ring-[#1A1A1A] text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] flex items-center gap-1">
                      Operaciones
                    </span>
                    <div className="flex gap-2">
                      {[
                        { id: 'sum', label: 'Suma', icon: <Plus size={14} /> },
                        { id: 'sub', label: 'Resta', icon: <Minus size={14} /> },
                        { id: 'mixed', label: 'Ambas', icon: <><Plus size={10} /><Minus size={10} /></> },
                      ].map(op => (
                        <button
                          key={op.id}
                          onClick={() => setSettings({...settings, operationType: op.id as OperationType})}
                          className={`flex-1 py-2 px-3 rounded-xl text-sm font-bold border flex items-center justify-center gap-2 transition-all ${
                            settings.operationType === op.id 
                              ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' 
                              : 'bg-white text-[#1A1A1A] border-[#E5E5E5] hover:border-[#1A1A1A]'
                          }`}
                        >
                           {op.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280]">
                      Dificultad de Números
                    </span>
                    <div className="flex gap-2">
                      {[
                        { id: 'easy', label: 'Fácil' },
                        { id: 'normal', label: 'Medio' },
                        { id: 'hard', label: 'Difícil' },
                      ].map(diff => (
                        <button
                          key={diff.id}
                          onClick={() => setSettings({...settings, difficulty: diff.id as DifficultyMode})}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${
                            settings.difficulty === diff.id 
                              ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' 
                              : 'bg-white text-[#1A1A1A] border-[#E5E5E5] hover:border-[#1A1A1A]'
                          }`}
                        >
                          {diff.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-auto">
                  <button 
                    onClick={startGame}
                    className="w-full bg-[#1A1A1A] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-[#1A1A1A1A]"
                  >
                    <Play size={20} fill="currentColor" /> EMPEZAR
                  </button>
                </div>
              </motion.div>
            )}

            {/* Game Playing Screen */}
            {gameState === 'playing' && (
              <motion.div 
                key="playing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center relative"
              >
                <div className="absolute top-0 right-0 text-xs font-bold text-[#6B7280]">
                  {currentIndex + 1} / {sequence.length}
                </div>
                
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, scale: 0.5, rotate: -5 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 1.5, rotate: 5 }}
                    transition={{ duration: 0.2 }}
                    className="text-center"
                  >
                    <div className="flex items-center justify-center gap-4">
                      <span className={`text-4xl font-bold ${sequence[currentIndex]?.operation === '+' ? 'text-green-500' : 'text-red-500'}`}>
                        {sequence[currentIndex]?.operation}
                      </span>
                      <span className="text-8xl font-black tabular-nums tracking-tighter">
                        {sequence[currentIndex]?.number}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-12 w-full">
                  <div className="h-1 bg-[#F5F5F5] rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-[#1A1A1A]"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: settings.speed, ease: "linear" }}
                      key={currentIndex}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* User Input Screen */}
            {gameState === 'input' && (
              <motion.div 
                key="input"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex-1 flex flex-col items-center justify-center space-y-8"
              >
                <div className="text-center space-y-2">
                  <h2 className="text-xl font-bold">¿Cuál es el resultado?</h2>
                  <p className="text-sm text-[#6B7280]">Escribe el total final de la secuencia</p>
                </div>

                <div className="relative w-full">
                  <input 
                    type="number"
                    autoFocus
                    placeholder="Tu respuesta..."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && checkAnswer()}
                    className="w-full text-center text-5xl font-black py-4 border-b-4 border-[#1A1A1A] focus:outline-none placeholder:text-[#E5E5E5] tabular-nums"
                  />
                </div>

                <button 
                  onClick={checkAnswer}
                  className="w-full bg-[#1A1A1A] text-white py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all"
                >
                  COMPROBAR
                </button>
              </motion.div>
            )}

            {/* Results Screen */}
            {gameState === 'result' && result && (
              <motion.div 
                key="result"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center space-y-6 text-center"
              >
                <div className={`p-4 rounded-full ${result.isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  {result.isCorrect ? <CheckCircle2 size={64} /> : <XCircle size={64} />}
                </div>

                <div className="space-y-1">
                  <h2 className="text-3xl font-black">
                    {result.isCorrect ? '¡Excelente!' : 'Casi...'}
                  </h2>
                  <p className="text-[#6B7280] font-medium">
                    {result.isCorrect ? 'Has calculado perfectamente.' : 'Sigue practicando tu agilidad.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full pt-4">
                  <div className="bg-[#F5F5F5] p-4 rounded-2xl">
                    <span className="text-[10px] font-bold uppercase text-[#6B7280] block mb-1">Tu Respuesta</span>
                    <span className={`text-2xl font-black ${result.isCorrect ? 'text-green-600' : 'text-red-500'}`}>{result.userValue}</span>
                  </div>
                  <div className="bg-[#F5F5F5] p-4 rounded-2xl">
                    <span className="text-[10px] font-bold uppercase text-[#6B7280] block mb-1">Correcto</span>
                    <span className="text-2xl font-black text-[#1A1A1A]">{result.correctValue}</span>
                  </div>
                </div>

                <div className="w-full flex gap-3 pt-4">
                  <button 
                    onClick={handleRestart}
                    className="flex-1 border-2 border-[#1A1A1A] text-[#1A1A1A] py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#F5F5F5] transition-all"
                  >
                    <ChevronLeft size={20} /> AJUSTES
                  </button>
                  <button 
                    onClick={startGame}
                    className="flex-[2] bg-[#1A1A1A] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all"
                  >
                    OTRA VEZ <RefreshCw size={18} />
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>

        {/* Footer Info */}
        {gameState === 'setup' && (
          <footer className="p-6 bg-[#F9F9F9] border-t border-[#E5E5E5] text-[10px] text-center text-[#6B7280] uppercase tracking-[0.2em] font-bold">
            Entrena tu cerebro cada día
          </footer>
        )}
      </div>
    </div>
  );
}
