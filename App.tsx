import React, { useState, useRef, useEffect } from 'react';
import { generateScript, generateSpeech, decodeAudioData, createWavBlob } from './services/geminiService';
import { saveToLibrary, getLibrary, deleteFromLibrary } from './services/storageService';
import { GeneratedScript, VoiceName, SectionAudioData, LibraryItem } from './types';
import ScriptSectionView from './components/ScriptSectionView';
import VoiceSelector from './components/VoiceSelector';
import LibraryView from './components/LibraryView';
import { BookOpenIcon, SparklesIcon, ArchiveBoxIcon, HomeIcon } from '@heroicons/react/24/solid';

const App: React.FC = () => {
  // Navigation State
  const [currentView, setCurrentView] = useState<'home' | 'library'>('home');

  // App State
  const [bookQuery, setBookQuery] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [scriptData, setScriptData] = useState<GeneratedScript | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>(VoiceName.Enceladus);
  const [error, setError] = useState<string | null>(null);
  
  // Library State
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);

  // Audio State per section
  const [sectionAudios, setSectionAudios] = useState<Record<number, SectionAudioData>>({});
  
  // Playback State
  const [playbackState, setPlaybackState] = useState<{
    activeSectionIndex: number | null;
    isPlaying: boolean;
    currentTime: number;
  }>({
    activeSectionIndex: null,
    isPlaying: false,
    currentTime: 0,
  });

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Load Library on Mount
  useEffect(() => {
    setLibraryItems(getLibrary());
  }, []);

  // Initialize Audio Player
  useEffect(() => {
    audioPlayerRef.current = new Audio();
    
    const handleTimeUpdate = () => {
      if (audioPlayerRef.current) {
        setPlaybackState(prev => ({
          ...prev,
          currentTime: audioPlayerRef.current?.currentTime || 0
        }));
      }
    };

    const handleEnded = () => {
      setPlaybackState(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
    };

    audioPlayerRef.current.addEventListener('timeupdate', handleTimeUpdate);
    audioPlayerRef.current.addEventListener('ended', handleEnded);

    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.removeEventListener('timeupdate', handleTimeUpdate);
        audioPlayerRef.current.removeEventListener('ended', handleEnded);
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    return audioContextRef.current;
  };

  const handleGenerateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookQuery.trim()) return;

    setIsGeneratingScript(true);
    setError(null);
    setScriptData(null);
    setSectionAudios({});
    setPlaybackState({ activeSectionIndex: null, isPlaying: false, currentTime: 0 });
    
    if(audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = "";
    }

    try {
      const data = await generateScript(bookQuery);
      setScriptData(data);
      
      // Auto-save to library
      const savedItem = saveToLibrary(data);
      setLibraryItems(getLibrary()); // Refresh library list

    } catch (err: any) {
      setError(err.message || "Failed to generate script");
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleGenerateSectionAudio = async (index: number, text: string) => {
    setSectionAudios(prev => ({
      ...prev,
      [index]: { ...prev[index], isGenerating: true, error: null }
    }));

    try {
      const arrayBuffer = await generateSpeech(text, selectedVoice);
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') await ctx.resume();
      const decodedBuffer = await decodeAudioData(arrayBuffer, ctx);
      const wavBlob = createWavBlob(arrayBuffer);
      const url = URL.createObjectURL(wavBlob);

      setSectionAudios(prev => ({
        ...prev,
        [index]: {
          isGenerating: false,
          audioUrl: url,
          duration: decodedBuffer.duration,
          error: null
        }
      }));

    } catch (err: any) {
      console.error(err);
      setSectionAudios(prev => ({
        ...prev,
        [index]: { 
            isGenerating: false, 
            audioUrl: null, 
            duration: 0, 
            error: "Generation failed. Try again." 
        }
      }));
    }
  };

  const handlePlayPause = (index: number) => {
    const audio = audioPlayerRef.current;
    if (!audio) return;

    const isCurrentSection = playbackState.activeSectionIndex === index;
    const sectionAudio = sectionAudios[index];

    if (!sectionAudio?.audioUrl) return;

    if (isCurrentSection) {
      if (playbackState.isPlaying) {
        audio.pause();
        setPlaybackState(prev => ({ ...prev, isPlaying: false }));
      } else {
        audio.play().catch(e => console.error("Play error:", e));
        setPlaybackState(prev => ({ ...prev, isPlaying: true }));
      }
    } else {
      audio.pause();
      audio.src = sectionAudio.audioUrl;
      audio.currentTime = 0;
      audio.play().catch(e => console.error("Play error:", e));
      setPlaybackState({
        activeSectionIndex: index,
        isPlaying: true,
        currentTime: 0
      });
    }
  };

  const handleSeek = (index: number, time: number) => {
    const audio = audioPlayerRef.current;
    if (!audio) return;
    
    if (playbackState.activeSectionIndex === index) {
      audio.currentTime = time;
      setPlaybackState(prev => ({ ...prev, currentTime: time }));
    } else {
      const sectionAudio = sectionAudios[index];
      if (sectionAudio?.audioUrl) {
         audio.src = sectionAudio.audioUrl;
         audio.currentTime = time;
         setPlaybackState({
             activeSectionIndex: index,
             isPlaying: false,
             currentTime: time
         });
      }
    }
  };

  // Library Handlers
  const handleSelectFromLibrary = (item: LibraryItem) => {
    setScriptData(item);
    setBookQuery(item.bookTitle);
    setCurrentView('home');
    setSectionAudios({}); // Reset audios as we don't store blobs
    setError(null);
  };

  const handleDeleteFromLibrary = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = deleteFromLibrary(id);
    setLibraryItems(updated);
  };

  return (
    <div className="min-h-screen bg-[#0f0c0a] text-[#e0deda] font-['Sarabun'] selection:bg-amber-900/50 selection:text-amber-100 relative overflow-x-hidden">
      
      {/* Background Ambience */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-amber-900/10 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Header with Navigation */}
      <header className="sticky top-0 z-50 bg-[#0f0c0a]/95 backdrop-blur-xl border-b border-[#2a2420] shadow-2xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-700 to-amber-900 rounded-lg flex items-center justify-center shadow-lg shadow-amber-900/30 border border-amber-600/20">
                        <SparklesIcon className="w-5 h-5 text-amber-100" />
                    </div>
                    <div>
                        <h1 className="text-xl font-serif font-bold text-amber-50 tracking-wide">StorySynthesizer <span className="text-amber-600">.</span></h1>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <nav className="flex items-center bg-[#151210] p-1 rounded-lg border border-[#2a2420]">
                    <button
                        onClick={() => setCurrentView('home')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                            currentView === 'home' 
                            ? 'bg-[#2a2420] text-amber-500 shadow-sm' 
                            : 'text-[#8a847f] hover:text-[#e5e5e5]'
                        }`}
                    >
                        <HomeIcon className="w-4 h-4" />
                        <span className="font-serif">Studio</span>
                    </button>
                    <button
                        onClick={() => setCurrentView('library')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                            currentView === 'library' 
                            ? 'bg-[#2a2420] text-amber-500 shadow-sm' 
                            : 'text-[#8a847f] hover:text-[#e5e5e5]'
                        }`}
                    >
                        <ArchiveBoxIcon className="w-4 h-4" />
                        <span className="font-serif">Library</span>
                        {libraryItems.length > 0 && (
                            <span className="bg-amber-900 text-amber-100 text-[10px] px-1.5 py-0.5 rounded-full">
                                {libraryItems.length}
                            </span>
                        )}
                    </button>
                </nav>
            </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 pb-32 relative z-10">
        
        {/* VIEW: HOME / STUDIO */}
        {currentView === 'home' && (
          <>
            {/* Input Section */}
            <section className="mb-16 animate-fade-in">
                <div className="bg-[#1c1917] rounded-xl p-2 border border-[#3a3430] shadow-2xl shadow-black/50 max-w-3xl mx-auto transform transition-transform duration-300">
                    <form onSubmit={handleGenerateScript} className="flex gap-0">
                        <div className="relative flex-1 group">
                            <BookOpenIcon className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-[#5a544f] group-focus-within:text-amber-500 transition-colors" />
                            <input
                                type="text"
                                value={bookQuery}
                                onChange={(e) => setBookQuery(e.target.value)}
                                placeholder="What book shall we explore today?"
                                className="w-full bg-[#1c1917] text-[#e5e5e5] rounded-l-lg pl-16 pr-4 py-5 focus:outline-none focus:bg-[#25211e] placeholder-[#5a544f] transition-all font-serif text-lg tracking-wide"
                                disabled={isGeneratingScript}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isGeneratingScript || !bookQuery.trim()}
                            className={`px-10 py-4 rounded-lg font-bold text-[#f5f5f5] transition-all flex items-center gap-3 tracking-wide border-l border-[#3a3430] ${
                                isGeneratingScript 
                                ? 'bg-[#2a2420] cursor-wait text-[#8a847f]' 
                                : 'bg-[#2a2420] hover:bg-[#3f3630] text-amber-500 hover:text-amber-400'
                            }`}
                        >
                            {isGeneratingScript ? (
                                <>
                                    <span className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"/>
                                    <span className="font-serif italic">Synthesizing...</span>
                                </>
                            ) : (
                                <>
                                    <span className="font-serif">Synthesize</span>
                                    <SparklesIcon className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </form>
                </div>
                {error && (
                    <div className="mt-6 mx-auto max-w-3xl p-4 bg-red-950/30 border border-red-900/50 text-red-300 rounded-lg text-sm text-center font-serif">
                        {error}
                    </div>
                )}
            </section>

            {/* Script Display */}
            {scriptData ? (
              <div className="space-y-10 animate-fade-in">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-[#2a2420]">
                    <div>
                        <span className="text-amber-600 text-xs font-bold tracking-[0.2em] uppercase mb-2 block">Current Manuscript</span>
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-[#f5f5f5] leading-tight">{scriptData.bookTitle}</h2>
                    </div>
                    
                    <div className="flex flex-col items-end gap-4 w-full md:w-auto">
                        <VoiceSelector 
                            selectedVoice={selectedVoice} 
                            onSelect={setSelectedVoice}
                            disabled={playbackState.isPlaying}
                        />
                    </div>
                </div>

                <div className="space-y-8">
                  {scriptData.sections.map((section, index) => (
                    <ScriptSectionView
                      key={index}
                      index={index}
                      section={section}
                      audioData={sectionAudios[index]}
                      isPlaying={playbackState.activeSectionIndex === index && playbackState.isPlaying}
                      currentTime={playbackState.activeSectionIndex === index ? playbackState.currentTime : 0}
                      onGenerateAudio={() => handleGenerateSectionAudio(index, section.content)}
                      onPlayPause={() => handlePlayPause(index)}
                      onSeek={(time) => handleSeek(index, time)}
                    />
                  ))}
                </div>
                
                <div className="text-center pt-16 pb-8">
                    <p className="text-[#5a544f] text-xs uppercase tracking-widest font-serif">AI Interpretation • Use with discretion</p>
                </div>
              </div>
            ) : (
                !isGeneratingScript && (
                    <div className="text-center py-24 opacity-60">
                       <div className="max-w-lg mx-auto">
                           <h3 className="text-3xl font-serif font-bold mb-6 text-[#4a4440]">The Grand Library Awaits</h3>
                           <p className="text-[#8a847f] font-serif italic text-lg leading-relaxed">
                               "A room without books is like a body without a soul."
                           </p>
                       </div>
                    </div>
               )
            )}
          </>
        )}

        {/* VIEW: LIBRARY */}
        {currentView === 'library' && (
            <div className="animate-fade-in">
                <div className="mb-8 border-b border-[#2a2420] pb-6">
                    <h2 className="text-3xl font-serif font-bold text-[#f5f5f5]">My Shelves</h2>
                    <p className="text-[#8a847f] font-serif italic mt-2">A collection of your synthesized knowledge.</p>
                </div>
                <LibraryView 
                    items={libraryItems} 
                    onSelect={handleSelectFromLibrary} 
                    onDelete={handleDeleteFromLibrary}
                />
            </div>
        )}

      </main>
    </div>
  );
};

export default App;
