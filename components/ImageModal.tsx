import React, { useEffect } from 'react';
import { Message } from '../types';

interface ImageModalProps {
  imageUrl: string;
  annotations: Message['annotations'];
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ imageUrl, annotations, onClose }) => {
  // Close modal on 'Escape' key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col md:flex-row overflow-hidden"
        onClick={(e) => e.stopPropagation()} // Prevent closing modal when clicking inside
      >
        <div className="md:w-2/3 flex-shrink-0 bg-gray-100 flex items-center justify-center p-4 relative">
           <img src={imageUrl} alt="Detailed illustration" className="max-w-full max-h-[80vh] object-contain rounded-md" />
            {annotations?.map((annotation, index) => (
                <div
                    key={index}
                    className="group absolute hover:bg-cyan-400/20 rounded-md transition-all duration-200 cursor-pointer"
                    style={{
                        left: `${annotation.box.x}%`,
                        top: `${annotation.box.y}%`,
                        width: `${annotation.box.width}%`,
                        height: `${annotation.box.height}%`,
                    }}
                >
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs bg-gray-800 text-white text-sm rounded-md px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-lg z-10">
                        {annotation.text}
                        <svg className="absolute text-gray-800 h-2 w-full left-0 top-full" x="0px" y="0px" viewBox="0 0 255 255"><polygon className="fill-current" points="0,0 127.5,127.5 255,0"/></svg>
                    </span>
                </div>
            ))}
        </div>
        <div className="md:w-1/3 p-6 flex flex-col overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-bold text-gray-800">Annotations</h3>
             <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-800"
              aria-label="Close modal"
            >
              <svg xmlns="http://www.w.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {annotations && annotations.length > 0 ? (
            <ul className="space-y-3 list-disc list-inside text-gray-700">
              {annotations.map((annotation, index) => (
                <li key={index} className="leading-relaxed">{annotation.text}</li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-600">No specific annotations were provided for this image.</p>
          )}
        </div>
      </div>
    </div>
  );
};