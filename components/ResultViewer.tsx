import React from 'react';
import { ImageFile } from '../types';

interface ResultViewerProps {
  resultImage: ImageFile | null;
  placeholder?: string;
  onDownload?: () => void;
}

export const ResultViewer: React.FC<ResultViewerProps> = ({ resultImage, placeholder, onDownload }) => {
  if (!resultImage) {
    return (
      <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed border-slate-700 bg-slate-800/20 text-slate-500">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 mb-3 opacity-50">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
        </svg>
        <p className="text-center">{placeholder || "AI Generated result will appear here"}</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[300px] relative rounded-xl overflow-hidden border-2 border-brand-500/50 bg-slate-900 shadow-2xl shadow-brand-900/20 group">
      <img 
        src={resultImage.previewUrl} 
        alt="Edited Result" 
        className="w-full h-full object-contain"
      />
      <div className="absolute top-2 left-2 bg-brand-600/90 backdrop-blur px-2 py-1 rounded text-xs font-mono text-white uppercase shadow-lg">
        AI Edited
      </div>
      
      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center pt-10">
        {onDownload && (
          <button 
            onClick={onDownload}
            className="flex items-center space-x-2 bg-white text-slate-900 px-4 py-2 rounded-full font-bold hover:scale-105 transition-transform shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 12.75l-3-3m0 0l-3 3m3-3v7.5" />
            </svg>
            <span>Download</span>
          </button>
        )}
      </div>
    </div>
  );
};