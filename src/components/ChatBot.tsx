import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { ResumeData } from '@/types/Resume';
import { askGeminiAboutResume } from '@/services/chatbotService';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

interface ChatBotProps {
  resumeData: ResumeData;
  jobTitle: string;
}

const ChatBot = ({ resumeData, jobTitle }: ChatBotProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Add initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: '1',
          content: `Hi there! I'm your resume analysis assistant. Ask me anything about the analysis for the ${jobTitle} position.`,
          sender: 'bot',
          timestamp: new Date()
        }
      ]);
    }
  }, [jobTitle, messages.length]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Animation for opening/closing
  useEffect(() => {
    if (isOpen) {
      gsap.fromTo(
        '.chatbot-card',
        { opacity: 0, y: 20, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!inputValue.trim()) return;
    
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    
    try {
      // Get response from Gemini
      const response = await askGeminiAboutResume(inputValue, resumeData, jobTitle);
      
      // Add bot response
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: response,
        sender: 'bot',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error getting response:', error);
      
      // Add error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Sorry, I encountered an error. Please try again.',
        sender: 'bot',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Chat toggle button */}
      <Button 
        onClick={toggleChat} 
        size="icon" 
        className="h-12 w-12 rounded-full shadow-lg bg-primary hover:bg-primary/90"
        aria-label={isOpen ? 'Close chat' : 'Open chat'}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </Button>
      
      {/* Chat window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-16 right-0 mb-2"
          >
            <Card className="chatbot-card w-80 sm:w-96 h-[450px] shadow-xl border border-primary bg-white">
              <CardHeader className="pb-2 bg-gray-50 border-b border-primary/20 rounded-t-lg">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg flex items-center gap-2 text-primary">
                    <MessageCircle size={18} className="text-primary" />
                    Resume Assistant
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-normal border-primary text-primary bg-white">
                    Powered by Gemini
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                <ScrollArea className="h-[320px] px-4">
                  <div className="space-y-4 py-4">
                    {messages.map((message) => (
                      <div 
                        key={message.id} 
                        className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div 
                          className={`max-w-[80%] rounded-lg px-3 py-2 shadow-sm font-medium text-sm
                            ${message.sender === 'user' 
                              ? 'bg-blue-100 text-gray-900' 
                              : 'bg-gray-100 text-gray-900'}`}
                        >
                          {message.sender === 'user' ? (
                            <p>{message.content}</p>
                          ) : (
                            <div className="space-y-1">
                              {message.content.split('\n').map((line, i) => {
                                if (line.trim().startsWith('•')) {
                                  return (
                                    <p key={i} className="pl-4 -indent-3">
                                      {line}
                                    </p>
                                  );
                                } else {
                                  return (
                                    <p key={i}>{line}</p>
                                  );
                                }
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] rounded-lg px-3 py-2 bg-gray-100 text-gray-900 shadow-sm">
                          <div className="flex items-center gap-2">
                            <Loader2 size={14} className="animate-spin" />
                            <p>Thinking...</p>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
              </CardContent>
              
              <CardFooter className="pt-2 bg-gray-50 border-t border-primary/20 rounded-b-lg">
                <form onSubmit={handleSubmit} className="flex w-full gap-2">
                  <Input
                    ref={inputRef}
                    value={inputValue}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about the resume analysis..."
                    disabled={isLoading}
                    className="flex-1 bg-white border-primary/30 focus:border-primary focus:ring-primary/20"
                  />
                  <Button 
                    type="submit" 
                    size="icon" 
                    disabled={isLoading || !inputValue.trim()}
                    className="bg-primary hover:bg-primary/90 text-white"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatBot;