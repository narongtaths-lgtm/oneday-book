import React from 'react';
import { ScriptSection, SectionAudioData } from '../types';
import { PlayIcon, StopIcon, ArrowDownTrayIcon, SparklesIcon } from '@heroicons/react/24/solid';

interface ScriptSectionViewProps {
  section: ScriptSection;
  index: number;
  audioData?: SectionAudioData;
  isPlaying: boolean;
  currentTime: number;
  onGenerateAudio: () => void;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const ScriptSectionView: React.FC<ScriptSectionViewProps> = ({ 
  section, 
  index, 
  audioData, 
  isPlaying, 
  currentTime,
  onGenerateAudio,
  onPlayPause,
  onSeek
}) => {
  return (
    <div className="group relative bg-[#151210] border border-[#2a2420] rounded-sm overflow-hidden transition-all duration-500 hover:border-amber-900/50 hover:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] flex flex-col">
      
      {/* Decorative Top Line */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-amber-900/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="p-6 md:p-8 border-b border-[#1f1b18] bg-[#1a1715]/50 flex justify-between items-start">
        <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#5a544f] group-hover:text-amber-700 transition-colors">
                Chapter 0{index + 1} • {section.type}
            </span>
            <h3 className="text-2xl font-serif font-medium text-[#e5e5e5] group-hover:text-amber-50 transition-colors">{section.title}</h3>
        </div>
      </div>
      
      <div className="p-8 md:p-10 flex-grow bg-[#151210]">
        <p className="text-[#b0aba5] leading-loose font-light whitespace-pre-wrap text-lg font-['Sarabun'] tracking-wide">
          {section.content}
        </p>
      </div>

      {/* Audio Footer */}
      <div className="bg-[#12100e] p-4 border-t border-[#1f1b18]">
        {!audioData?.audioUrl ? (
          <button
            onClick={onGenerateAudio}
            disabled={audioData?.isGenerating}
            className={`w-full py-4 rounded-sm font-serif italic text-sm transition-all flex items-center justify-center gap-3 ${
              audioData?.isGenerating 
                ? 'bg-[#1a1715] text-[#4a4440] cursor-wait' 
                : 'bg-[#1a1715] text-[#8a847f] hover:bg-[#25211e] hover:text-amber-500 border border-transparent hover:border-amber-900/30'
            }`}
          >
            {audioData?.isGenerating ? (
              <>
                <span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"/>
                Brewing Audio...
              </>
            ) : (
              <>
                <SparklesIcon className="w-4 h-4 opacity-50" />
                Narrate this Chapter
              </>
            )}
          </button>
        ) : (
          <div className="flex flex-col gap-4 px-2 py-1">
            <div className="flex items-center gap-6">
               <button
                  onClick={onPlayPause}
                  className={`flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 border ${
                    isPlaying 
                      ? 'bg-amber-950/30 border-amber-800 text-amber-500 shadow-[0_0_15px_rgba(217,119,6,0.1)]' 
                      : 'bg-[#1a1715] border-[#2a2420] text-[#8a847f] hover:border-amber-900 hover:text-amber-500'
                  }`}
                >
                  {isPlaying ? <StopIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5 ml-1" />}
                </button>
                
                <div className="flex-grow space-y-2">
                  <div className="flex justify-between text-[10px] text-[#5a544f] font-serif tracking-widest uppercase">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(audioData.duration)}</span>
                  </div>
                  
                  <div className="relative w-full h-1 bg-[#2a2420] rounded-full overflow-hidden">
                     {/* Custom Slider Styling Simulation */}
                     <div 
                        className="absolute top-0 left-0 h-full bg-amber-700/80 transition-all duration-100 ease-linear"
                        style={{ width: `${(currentTime / (audioData.duration || 1)) * 100}%` }}
                     />
                    <input
                        type="range"
                        min="0"
                        max={audioData.duration || 100}
                        value={currentTime}
                        onChange={(e) => onSeek(Number(e.target.value))}
                        className="absolute top-[-5px] left-0 w-full h-4 opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <a
                  href={audioData.audioUrl}
                  download={`${section.title.replace(/\s+/g, '_')}.wav`}
                  className="p-3 rounded-full bg-[#1a1715] text-[#4a4440] hover:text-amber-500 transition-colors border border-transparent hover:border-amber-900/30"
                  title="Export Audio"
                >
                  <ArrowDownTrayIcon className="w-5 h-5" />
                </a>
            </div>
            {audioData.error && (
               <p className="text-xs text-red-900/70 font-serif italic text-center">{audioData.error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScriptSectionView;