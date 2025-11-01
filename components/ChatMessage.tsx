import React from 'react';
import { marked } from 'marked';
import { Message } from '../types';

interface ChatMessageProps {
  message: Message;
  onSuggestionClick: (suggestion: string) => void;
  onImageClick: (imageUrl: string, annotations: Message['annotations']) => void;
  isLoading: boolean;
}

const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
);

const ModelIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.467 5.342c.535-.853.336-1.996-.462-2.82-1.353-1.393-3.56-1.503-5.022-.245l-1.483 1.28-1.483-1.28c-1.462-1.258-3.67-.1.43-5.022.245-1.127-1.427-1.427.462 2.82s-.732 2.164.462 2.82c.8.64 1.944.542 2.73.11l1.483-1.28 1.483 1.28c.786.432 1.93.53 2.73-.11zm-1.414 1.414c.786-.432 1.222-1.393.92-2.28-1.02-3.08-3.66-3.83-5.59-1.92l-1.483 1.28-1.483-1.28c-1.93-1.91-4.57.84-5.59 1.92-.302.887.134 1.848.92 2.28l1.483 1.28-1.483 1.28c-.786.432-1.222 1.393-.92 2.28 1.02 3.08 3.66 3.83 5.59 1.92l1.483-1.28 1.483 1.28c1.93 1.91 4.57-.84 5.59-1.92.302-.887-.134-1.848-.92-2.28l-1.483-1.28 1.483-1.28z" />
    </svg>
);

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onSuggestionClick, onImageClick, isLoading }) => {
  const isUserModel = message.role === 'model';

  const createMarkup = (content: string) => {
    // Basic sanitization
    const sanitizedHtml = marked.parse(content, { gfm: true, breaks: true });
    return { __html: sanitizedHtml };
  };

  return (
    <div className={`flex items-start gap-4 my-4 ${isUserModel ? '' : 'justify-end'}`}>
      {isUserModel && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-700 flex items-center justify-center">
          <ModelIcon />
        </div>
      )}
      <div 
        className={`max-w-md lg:max-w-2xl px-5 py-3 rounded-2xl shadow-md prose ${
          isUserModel 
            ? 'bg-white text-gray-800 rounded-bl-none' 
            : 'bg-green-100 text-gray-800 rounded-br-none'
        }`}
      >
        {message.role === 'user' && message.imageUrl && (
            <img 
              src={message.imageUrl} 
              alt="User upload" 
              className="mt-2 mb-2 rounded-lg max-w-full h-auto shadow-sm"
            />
        )}
        <div dangerouslySetInnerHTML={createMarkup(message.content)} />

        {message.imageIsLoading && (
            <div className="mt-4 p-4 border border-gray-200 rounded-lg animate-pulse bg-gray-50">
                <div className="w-full h-48 bg-gray-200 rounded"></div>
                <p className="text-center text-sm text-gray-500 mt-2">Generating illustration...</p>
            </div>
        )}
        {isUserModel && message.imageUrl && (
            <button 
                onClick={() => onImageClick(message.imageUrl!, message.annotations || [])}
                className="mt-4 rounded-lg shadow-md w-full block text-left group overflow-hidden"
                aria-label="View image with annotations"
            >
              <img 
                  src={message.imageUrl} 
                  alt="Generated illustration" 
                  className="w-full h-auto transition-transform duration-300 group-hover:scale-105"
              />
            </button>
        )}
        
        {message.suggestions && message.suggestions.length > 0 && (
            <div className="mt-4 pt-3 border-t border-gray-200 flex flex-wrap gap-2">
                {message.suggestions.map((suggestion, index) => (
                    <button
                        key={index}
                        onClick={() => onSuggestionClick(suggestion)}
                        disabled={isLoading}
                        className="text-sm px-3 py-1 bg-green-100 text-green-800 rounded-full hover:bg-green-200 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {suggestion}
                    </button>
                ))}
            </div>
        )}
      </div>
       {!isUserModel && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
          <UserIcon />
        </div>
      )}
    </div>
  );
};