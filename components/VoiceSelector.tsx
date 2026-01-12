import React from 'react';
import { VoiceName } from '../types';

interface VoiceSelectorProps {
  selectedVoice: VoiceName;
  onSelect: (voice: VoiceName) => void;
  disabled?: boolean;
}

const VoiceSelector: React.FC<VoiceSelectorProps> = ({ selectedVoice, onSelect, disabled }) => {
  return (
    <div className="flex flex-col space-y-3">
      <label className="text-xs font-bold text-[#8a847f] uppercase tracking-widest text-right">Narrator Persona</label>
      <div className="flex flex-wrap gap-2 justify-end max-w-md">
        {Object.values(VoiceName).map((voice) => (
          <button
            key={voice}
            onClick={() => onSelect(voice)}
            disabled={disabled}
            className={`px-4 py-1.5 rounded text-sm font-medium transition-all duration-300 font-serif border ${
              selectedVoice === voice
                ? 'bg-amber-900/40 border-amber-600 text-amber-100 shadow-[0_0_15px_rgba(217,119,6,0.2)]'
                : 'bg-[#1c1917] border-[#2a2420] text-[#5a544f] hover:border-[#4a4440] hover:text-[#8a847f]'
            } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
          >
            {voice}
          </button>
        ))}
      </div>
    </div>
  );
};

export default VoiceSelector;