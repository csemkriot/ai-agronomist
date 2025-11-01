import React, { useState, useRef, useEffect } from 'react';
// Correctly import from @google/genai according to guidelines
import { GoogleGenAI, Type, Modality } from '@google/genai';
import { Message } from './types';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ImageModal } from './components/ImageModal';

// Per guidelines, initialize with an object containing the apiKey from process.env
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

// A pool of starter questions for a more dynamic experience
const starterQuestions = [
    "My tomato leaves are yellowing and have small white spots. What's wrong?",
    "How can I organically treat aphids on my rose bushes?",
    "What's the best way to improve sandy soil for growing vegetables?",
    "I see powdery mildew on my squash plants. What should I do?",
    "What are some water-wise irrigation techniques for a home garden?",
    "How do I create a good compost pile?",
    "My pepper plants are dropping their flowers. Why is this happening?",
    "What are the signs of a nitrogen deficiency in corn plants?",
    "Can you suggest some natural pesticides for a vegetable garden?"
];

// Helper to get random suggestions
const getRandomSuggestions = (arr: string[], count: number): string[] => {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// Helper to convert File to a base64 string
const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // result is a data URL (e.g., "data:image/jpeg;base64,ABC..."), we only want the base64 part
            const result = reader.result as string;
            resolve(result.split(',')[1]);
        };
        reader.onerror = error => reject(error);
    });
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(() => {
    const initialSuggestions = getRandomSuggestions(starterQuestions, 3);
    return [{
      id: 'initial',
      role: 'model',
      content: "Welcome to your AI Agronomist Assistant! I can help you diagnose crop issues, suggest sustainable treatments, and generate interactive, annotated illustrations to guide you. \n\nTo get started, describe your problem, upload a photo, or select one of the questions below.",
      suggestions: initialSuggestions,
    }];
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modalState, setModalState] = useState<{ isOpen: boolean; imageUrl: string; annotations: Message['annotations'] }>({
    isOpen: false,
    imageUrl: '',
    annotations: [],
  });

  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to bottom of chat on new message
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);
  
  const handleSuggestionClick = (suggestion: string) => {
    // We pass null for the imageFile when a suggestion is clicked.
    handleSubmit({ preventDefault: () => {} } as React.FormEvent, null, suggestion);
  };

  const handleImageClick = (imageUrl: string, annotations: Message['annotations']) => {
    setModalState({ isOpen: true, imageUrl, annotations });
  };
  
  const handleCloseModal = () => {
    setModalState({ isOpen: false, imageUrl: '', annotations: [] });
  };

  const handleSubmit = async (e: React.FormEvent, imageFile: File | null = null, suggestion?: string) => {
    e.preventDefault();
    const currentInput = suggestion || input;
    if ((!currentInput.trim() && !imageFile) || isLoading) return;

    let userImagePreviewUrl: string | undefined;
    if (imageFile) {
        userImagePreviewUrl = URL.createObjectURL(imageFile);
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: currentInput,
      imageUrl: userImagePreviewUrl
    };
    
    setMessages((prev) => [...prev.map(m => ({ ...m, suggestions: []})), userMessage]);
    setInput('');
    setIsLoading(true);

    const modelMessageId = (Date.now() + 1).toString();
    
    try {
      // Step 1: Get diagnosis, treatment, and image prompt using a structured JSON response.
      const annotationSchema = {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          box: {
            type: Type.OBJECT,
            properties: {
              x: { type: Type.NUMBER, description: "Percentage from the left edge (0-100)" },
              y: { type: Type.NUMBER, description: "Percentage from the top edge (0-100)" },
              width: { type: Type.NUMBER, description: "Width as a percentage (0-100)" },
              height: { type: Type.NUMBER, description: "Height as a percentage (0-100)" }
            },
            required: ['x', 'y', 'width', 'height']
          }
        },
        required: ['text', 'box']
      };

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          diagnosis: { 
            type: Type.STRING,
            description: "A concise diagnosis of the plant issue OR a title for the general question's answer."
          },
          treatment: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "A list of actionable steps to treat the issue OR the main points of the answer."
          },
          prevention: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "A list of preventative measures OR additional tips related to the question."
          },
          suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Three relevant follow-up questions the user might ask."
          },
          image_prompt: {
            type: Type.STRING,
            description: "A detailed, descriptive prompt for an image generation model to illustrate the issue or topic. Should be visually specific."
          },
          annotations: {
            type: Type.ARRAY,
            items: annotationSchema,
            description: "A list of annotations explaining key visual features. For each, provide a text description and a bounding box (`box`) with `x`, `y`, `width`, `height` as percentages (0-100) indicating the feature's location in the image."
          }
        },
        required: ['diagnosis', 'treatment', 'prevention', 'suggestions', 'image_prompt', 'annotations'],
      };
      
      const systemPrompt = `You are an expert AI Agronomist. Your task is to analyze the user's input and any provided image, then respond in a structured JSON format.

First, determine the user's intent:
1.  **Problem Diagnosis:** The user is describing or showing a specific issue with a plant (e.g., "yellow leaves", "spots", "pests on my roses", or an image of a sick plant).
2.  **General Question:** The user is asking for information or instructions without describing a specific problem (e.g., "how do I make compost?", "what are natural pesticides?").

Based on the intent, populate the JSON fields as follows:

**If the intent is Problem Diagnosis (prioritize the image if provided):**
- \`diagnosis\`: A concise diagnosis of the plant disease or pest issue.
- \`treatment\`: A list of actionable steps to treat the issue.
- \`prevention\`: A list of preventative measures for the future.
- \`suggestions\`: Three relevant follow-up questions a user might have about the diagnosis or treatment.
- \`image_prompt\`: A detailed, descriptive prompt for an image generation model to create a clear, annotated illustration of the diagnosed issue.
- \`annotations\`: A list of annotations explaining key visual features in the generated image.

**If the intent is General Question:**
- \`diagnosis\`: A clear, concise title for the answer (e.g., "Guide to Natural Pesticides").
- \`treatment\`: Use this field to provide the main body of the answer, formatted as a list of steps, methods, or key points.
- \`prevention\`: Use this field to provide additional tips, best practices, or things to avoid related to the topic. If not applicable, provide an empty array.
- \`suggestions\`: Three relevant follow-up questions to help the user explore the topic further.
- \`image_prompt\`: A detailed prompt for an image that visually summarizes or illustrates the main concept of the answer (e.g., "an infographic showing various natural pesticides like neem oil, ladybugs, and soapy water being used in a vibrant vegetable garden").
- \`annotations\`: A list of annotations explaining key elements in the generated image.

User input: "${currentInput}"`;

      const parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [{ text: systemPrompt }];

      if (imageFile) {
        const base64Data = await fileToBase64(imageFile);
        parts.push({
            inlineData: {
                mimeType: imageFile.type,
                data: base64Data
            }
        });
      }

      // Use a model suited for complex reasoning and multimodal input
      const diagnosisResponse = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: responseSchema,
        },
      });

      const responseJsonText = diagnosisResponse.text;
      const parsedData = JSON.parse(responseJsonText);

      const formattedContent = `
### Diagnosis
**${parsedData.diagnosis}**

### Treatment Plan
${parsedData.treatment.map((step: string) => `- ${step}`).join('\n')}

${parsedData.prevention && parsedData.prevention.length > 0 ? `### Prevention Plan
${parsedData.prevention.map((step: string) => `- ${step}`).join('\n')}` : ''}
      `;

      const modelResponseMessage: Message = {
        id: modelMessageId,
        role: 'model',
        content: formattedContent.trim(),
        suggestions: parsedData.suggestions,
        annotations: parsedData.annotations,
        imageIsLoading: true,
      };

      setMessages((prev) => [...prev, modelResponseMessage]);

      // Step 2: Generate the image using the prompt from the first response.
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: parsedData.image_prompt }],
        },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
      
      const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      let imageUrl: string | undefined = undefined;
      if (imagePart && imagePart.inlineData) {
        const base64ImageBytes = imagePart.inlineData.data;
        imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
      
      setMessages((prev) => prev.map((msg) => 
        msg.id === modelMessageId 
          ? { ...msg, imageUrl: imageUrl, imageIsLoading: false } 
          : msg
      ));

    } catch (error) {
      console.error("Error generating content:", error);
      const errorMessage: Message = {
        id: modelMessageId,
        role: 'model',
        content: 'Sorry, I encountered an error. Please try again.',
      };
      setMessages((prev) => prev.find(m => m.id === modelMessageId) ? prev.map(m => m.id === modelMessageId ? errorMessage : m) : [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Clean up the object URL for the user's image preview
      if(userImagePreviewUrl) {
          URL.revokeObjectURL(userImagePreviewUrl);
      }
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans">
      <header className="p-4 border-b border-gray-200 bg-white shadow-sm">
        <h1 className="text-2xl font-bold text-green-800 text-center">AI Agronomist Assistant</h1>
      </header>
      <main ref={chatContainerRef} className="flex-grow p-4 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          {messages.map((message) => (
            <ChatMessage 
              key={message.id} 
              message={message} 
              onSuggestionClick={handleSuggestionClick}
              onImageClick={handleImageClick}
              isLoading={isLoading} 
            />
          ))}
          {isLoading && <LoadingSpinner />}
        </div>
      </main>
      <footer className="sticky bottom-0">
        <ChatInput 
          input={input} 
          setInput={setInput} 
          isLoading={isLoading} 
          onSubmit={handleSubmit} 
        />
      </footer>
      {modalState.isOpen && (
        <ImageModal 
          imageUrl={modalState.imageUrl}
          annotations={modalState.annotations}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};

export default App;