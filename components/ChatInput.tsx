import React, { useState, useRef, useEffect } from 'react';

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  isLoading: boolean;
  onSubmit: (e: React.FormEvent, imageFile: File | null) => void;
}

// --- SVG Icons ---

const SendIcon = ({ isLoading }: { isLoading: boolean }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        className={`h-6 w-6 transform transition-transform duration-200 ${isLoading ? 'rotate-45' : 'rotate-0'}`} 
        fill="none" 
        viewBox="0 0 24 24" 
        stroke="currentColor"
    >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
);

const CameraIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
);

const MicIcon = ({ isListening }: { isListening: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
       {isListening ? (
         <>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" className="animate-ping opacity-75 absolute" />
         </>
       ) : (
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
       )}
    </svg>
);


// --- Component ---

export const ChatInput: React.FC<ChatInputProps> = ({ input, setInput, isLoading, onSubmit }) => {
  const [image, setImage] = useState<{ file: File, previewUrl: string } | null>(null);
  const [isListening, setIsListening] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null); // Using 'any' for SpeechRecognition
  const baseTextRef = useRef(''); // Ref to store text before voice input starts

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser.");
      return;
    }
      
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };
    
    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      setInput(baseTextRef.current + finalTranscript + interimTranscript);

      if (finalTranscript) {
        baseTextRef.current += finalTranscript;
      }
    };
    recognitionRef.current = recognition;

    return () => {
        recognitionRef.current?.abort();
    };

  }, []); // Run only once on mount

  const handleMicClick = () => {
     if (!recognitionRef.current) {
      alert("Speech recognition is not supported by your browser.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      baseTextRef.current = input ? input + ' ' : '';
      recognitionRef.current?.start();
    }
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setImage({ file, previewUrl });
    }
    event.target.value = ''; // Reset input to allow selecting the same file again
  };
  
  const removeImage = () => {
      if(image) {
        URL.revokeObjectURL(image.previewUrl);
        setImage(null);
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
      if (isListening) {
          recognitionRef.current?.stop();
      }
      onSubmit(e, image?.file || null);
      removeImage();
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-white/80 backdrop-blur-sm border-t border-gray-200">
      <div className="max-w-4xl mx-auto">
        {image && (
            <div className="mb-2 relative w-24 h-24 p-1 border rounded-md shadow-sm bg-gray-100">
                <img src={image.previewUrl} alt="Image preview" className="w-full h-full object-cover rounded"/>
                <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold shadow-lg"
                    aria-label="Remove image"
                >
                    &times;
                </button>
            </div>
        )}
        <div className="flex items-center gap-2">
            {/* Hidden inputs for camera and file upload */}
            <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={cameraInputRef}
                onChange={handleFileChange}
                className="hidden"
            />
            <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
            />
            
            {/* Visible Icon Buttons */}
            <button
                type="button"
                disabled={isLoading}
                onClick={() => cameraInputRef.current?.click()}
                className="text-gray-500 p-3 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 transition-colors"
                aria-label="Take Photo"
            >
                <CameraIcon />
            </button>
            <button
                type="button"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="text-gray-500 p-3 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 transition-colors"
                aria-label="Upload from Library"
            >
                <UploadIcon />
            </button>
             <button
                type="button"
                disabled={isLoading}
                onClick={handleMicClick}
                className={`relative p-3 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 transition-colors ${
                  isListening ? 'text-red-500' : 'text-gray-500'
                }`}
                aria-label="Use voice input"
            >
                <MicIcon isListening={isListening} />
            </button>
            
            <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your crop issue or ask a question..."
            disabled={isLoading}
            className="flex-grow p-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 transition-shadow duration-200 disabled:opacity-50"
            aria-label="Chat input"
            />
            <button
            type="submit"
            disabled={isLoading || (!input.trim() && !image)}
            className="bg-green-600 text-white p-3 rounded-full hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200"
            aria-label="Send message"
            >
            <SendIcon isLoading={isLoading} />
            </button>
        </div>
      </div>
    </form>
  );
};