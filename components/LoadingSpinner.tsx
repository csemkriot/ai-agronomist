
import React from 'react';

export const LoadingSpinner: React.FC = () => {
    return (
        <div className="flex items-start gap-4 my-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-700 flex items-center justify-center animate-pulse">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.467 5.342c.535-.853.336-1.996-.462-2.82-1.353-1.393-3.56-1.503-5.022-.245l-1.483 1.28-1.483-1.28c-1.462-1.258-3.67-.1.43-5.022.245-1.127-1.427-1.427.462 2.82s-.732 2.164.462 2.82c.8.64 1.944.542 2.73.11l1.483-1.28 1.483 1.28c.786.432 1.93.53 2.73-.11zm-1.414 1.414c.786-.432 1.222-1.393.92-2.28-1.02-3.08-3.66-3.83-5.59-1.92l-1.483 1.28-1.483-1.28c-1.93-1.91-4.57.84-5.59 1.92-.302.887.134 1.848.92 2.28l1.483 1.28-1.483 1.28c-.786.432-1.222 1.393-.92 2.28 1.02 3.08 3.66 3.83 5.59 1.92l1.483-1.28 1.483 1.28c1.93 1.91 4.57-.84 5.59-1.92.302-.887-.134-1.848-.92-2.28l-1.483-1.28 1.483-1.28z" />
                </svg>
            </div>
            <div className="max-w-md lg:max-w-2xl px-5 py-3 rounded-2xl shadow-md bg-white text-gray-800 rounded-bl-none">
                <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                    <span className="text-gray-500">Agronomist is thinking...</span>
                </div>
            </div>
        </div>
    );
};
