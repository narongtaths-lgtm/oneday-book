import React from 'react';
import { LibraryItem } from '../types';
import { BookOpenIcon, TrashIcon, ClockIcon } from '@heroicons/react/24/solid';

interface LibraryViewProps {
  items: LibraryItem[];
  onSelect: (item: LibraryItem) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

const LibraryView: React.FC<LibraryViewProps> = ({ items, onSelect, onDelete }) => {
  if (items.length === 0) {
    return (
      <div className="text-center py-24 opacity-60">
        <div className="max-w-lg mx-auto">
            <BookOpenIcon className="w-16 h-16 mx-auto text-[#3a3430] mb-6" />
            <h3 className="text-2xl font-serif font-bold mb-4 text-[#4a4440]">Your Shelves Are Empty</h3>
            <p className="text-[#8a847f] font-serif italic text-lg">
                "We write to taste life twice, in the moment and in retrospect."
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
      {items.map((item) => (
        <div 
          key={item.id}
          onClick={() => onSelect(item)}
          className="group relative bg-[#151210] border border-[#2a2420] rounded-sm p-6 cursor-pointer transition-all duration-300 hover:border-amber-900/60 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.7)]"
        >
          {/* Spine Decoration */}
          <div className="absolute left-0 top-4 bottom-4 w-1 bg-[#2a2420] group-hover:bg-amber-900/50 transition-colors" />

          <div className="pl-4">
            <h3 className="text-xl font-serif font-bold text-[#e5e5e5] mb-2 line-clamp-2 leading-tight group-hover:text-amber-100 transition-colors">
              {item.bookTitle}
            </h3>
            <div className="flex items-center gap-2 text-[#5a544f] text-xs uppercase tracking-widest mb-4">
              <ClockIcon className="w-3 h-3" />
              <span>{new Date(item.createdAt).toLocaleDateString()}</span>
            </div>
            
            <p className="text-[#8a847f] text-sm line-clamp-3 font-serif italic border-l-2 border-[#2a2420] pl-3 mb-6">
              {item.sections[0]?.content.substring(0, 100)}...
            </p>

            <div className="flex items-center justify-between mt-auto">
              <span className="text-amber-700 text-xs font-bold uppercase tracking-widest group-hover:text-amber-600 transition-colors">
                Open Manuscript
              </span>
              <button 
                onClick={(e) => onDelete(item.id, e)}
                className="p-2 rounded-full hover:bg-red-900/20 text-[#3a3430] hover:text-red-500 transition-colors z-10"
                title="Remove from library"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LibraryView;
