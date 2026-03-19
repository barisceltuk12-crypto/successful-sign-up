import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageCircle, 
  Phone, 
  Video, 
  User, 
  MapPin, 
  Heart, 
  Send, 
  X, 
  ArrowLeft,
  Mic,
  MicOff,
  VideoOff,
  Camera,
  AlertCircle,
  Check,
  CheckCheck,
  Smile,
  Loader2,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { PROFILES } from './constants';
import { Profile, Message } from './types';
import { getAIResponse } from './services/geminiService';

const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👍'];

export default function App() {
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [view, setView] = useState<'list' | 'detail' | 'chat' | 'call' | 'video' | 'my-profile'>('list');
  const [userProfile, setUserProfile] = useState<Partial<Profile>>({
    firstName: 'Ben',
    bio: 'Merhaba, ben yeni bir kullanıcıyım.',
    photos: ['https://picsum.photos/seed/user/400/400'],
    interests: ['Müzik', 'Seyahat'],
    age: 25,
    location: 'İstanbul',
    personality: 'Samimi, meraklı ve eğlenceli.'
  });
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callTimer, setCallTimer] = useState(0);
  const [userStream, setUserStream] = useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [activeReactionPicker, setActiveReactionPicker] = useState<string | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const timerIntervalRef = useRef<any>(null);
  const connectionIntervalRef = useRef<any>(null);
  const userStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserProfile(prev => ({
          ...prev,
          photos: [reader.result as string, ...(prev.photos?.slice(1) || [])]
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'tr-TR';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(prev => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMediaError("Mikrofon izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.");
        } else if (event.error === 'no-speech') {
          // Ignore no-speech errors to avoid annoying the user
        } else {
          setMediaError("Ses tanıma hatası: " + event.error);
        }
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    setMediaError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (error) {
        console.error('Failed to start recognition:', error);
      }
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (view === 'call' || view === 'video') {
      startCall(view === 'video');
    }
    return () => {
      stopCall();
    };
  }, [view]);

  useEffect(() => {
    if (userVideoRef.current && userStream) {
      userVideoRef.current.srcObject = userStream;
    }
  }, [userStream]);

  const startCall = async (withVideo: boolean) => {
    setIsCallActive(false);
    setCallTimer(0);
    setMediaError(null);

    try {
      const constraints = { 
        video: withVideo, 
        audio: true 
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setUserStream(stream);
      userStreamRef.current = stream;
    } catch (err: any) {
      console.error("Error accessing media devices:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.message?.includes('Permission dismissed') || err.message?.includes('Permission denied')) {
        setMediaError("Kamera veya mikrofon izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMediaError("Kamera veya mikrofon bulunamadı.");
      } else {
        setMediaError("Medya cihazlarına erişilemedi: " + (err.message || "Bilinmeyen hata"));
      }
    }

    // Simulate call connection after 3 seconds
    setTimeout(() => {
      setIsCallActive(true);
      timerIntervalRef.current = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);

      // Simulate random connection issues
      connectionIntervalRef.current = setInterval(() => {
        if (Math.random() > 0.7) {
          setIsReconnecting(true);
          setTimeout(() => {
            setIsReconnecting(false);
          }, 3000 + Math.random() * 2000);
        }
      }, 8000);
    }, 3000);
  };

  const stopCall = () => {
    setIsCallActive(false);
    setCallTimer(0);
    setIsReconnecting(false);
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (connectionIntervalRef.current) {
      clearInterval(connectionIntervalRef.current);
      connectionIntervalRef.current = null;
    }
    if (userStreamRef.current) {
      userStreamRef.current.getTracks().forEach(track => track.stop());
      userStreamRef.current = null;
    }
    setUserStream(null);
    setMediaError(null);
  };

  const endCall = () => {
    stopCall();
    setView('chat');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || !selectedProfile) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: inputText,
      timestamp: Date.now(),
      status: 'sent',
    };

    const profileId = selectedProfile.id;
    setMessages(prev => ({
      ...prev,
      [profileId]: [...(prev[profileId] || []), userMsg]
    }));
    setInputText('');
    setIsTyping(true);
    setActiveReactionPicker(null);

    // Simulate delivery and read status
    setTimeout(() => {
      setMessages(prev => ({
        ...prev,
        [profileId]: prev[profileId].map(m => m.id === userMsg.id ? { ...m, status: 'delivered' } : m)
      }));
    }, 1000);

    setTimeout(() => {
      setMessages(prev => ({
        ...prev,
        [profileId]: prev[profileId].map(m => m.id === userMsg.id ? { ...m, status: 'read' } : m)
      }));
    }, 2500);

    try {
      const history = (messages[profileId] || []).concat(userMsg).map(m => ({
        role: m.sender === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: m.text }]
      }));

      const aiText = await getAIResponse(selectedProfile, history);
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: aiText || '...',
        timestamp: Date.now(),
      };

      setMessages(prev => ({
        ...prev,
        [profileId]: [...(prev[profileId] || []), aiMsg]
      }));
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleReaction = (messageId: string, emoji: string) => {
    if (!selectedProfile) return;
    const profileId = selectedProfile.id;
    setMessages(prev => ({
      ...prev,
      [profileId]: prev[profileId].map(m => {
        if (m.id !== messageId) return m;
        const reactions = { ...(m.reactions || {}) };
        if (reactions[emoji]) {
          delete reactions[emoji];
        } else {
          reactions[emoji] = 1;
        }
        return { ...m, reactions };
      })
    }));
    setActiveReactionPicker(null);
  };

  const handleFeedback = (messageId: string, feedbackType: 'up' | 'down') => {
    if (!selectedProfile) return;
    const profileId = selectedProfile.id;
    setMessages(prev => ({
      ...prev,
      [profileId]: prev[profileId].map(m => 
        m.id === messageId ? { ...m, feedback: m.feedback === feedbackType ? undefined : feedbackType } : m
      )
    }));
  };

  const renderListView = () => (
    <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl overflow-hidden flex flex-col">
      <header className="p-6 border-b border-zinc-100 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Luna</h1>
        <div className="flex gap-3">
          <button 
            onClick={() => setView('my-profile')}
            className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center hover:bg-zinc-200 transition-colors"
          >
            <User className="w-5 h-5 text-zinc-600" />
          </button>
          <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
          </div>
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {PROFILES.map((profile) => (
          <motion.div
            key={profile.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setSelectedProfile(profile);
              setView('detail');
            }}
            className="relative h-64 rounded-2xl overflow-hidden cursor-pointer group shadow-lg"
          >
            <img 
              src={profile.photos[0]} 
              alt={profile.firstName}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 p-4 text-white">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{profile.firstName}, {profile.age}</h2>
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </div>
              <div className="flex items-center gap-1 text-sm opacity-90">
                <MapPin className="w-3 h-3" />
                <span>{profile.location}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const openChat = (profile: Profile) => {
    setSelectedProfile(profile);
    setView('chat');
    
    // Add welcome message if chat is empty
    if (!messages[profile.id] || messages[profile.id].length === 0) {
      const welcomeMsg: Message = {
        id: 'welcome-' + profile.id,
        sender: 'ai',
        text: `Selam! Ben ${profile.firstName}. ${profile.location}'da yaşıyorum. Tanıştığımıza sevindim 😊`,
        timestamp: Date.now(),
      };
      setMessages(prev => ({
        ...prev,
        [profile.id]: [welcomeMsg]
      }));
    }
  };

  const renderDetailView = () => {
    if (!selectedProfile) return null;
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl overflow-hidden flex flex-col relative">
        <button 
          onClick={() => setView('list')}
          className="absolute top-4 left-4 z-10 p-2 bg-white/20 backdrop-blur-md rounded-full text-white"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="h-[60vh] overflow-x-auto flex snap-x snap-mandatory">
          {selectedProfile.photos.map((photo, idx) => (
            <div key={idx} className="min-w-full h-full snap-center">
              <img 
                src={photo} 
                alt={`${selectedProfile.firstName} ${idx}`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          ))}
        </div>

        <div className="flex-1 bg-white rounded-t-3xl -mt-8 p-6 space-y-6 shadow-2xl z-20">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold text-zinc-900">{selectedProfile.firstName} {selectedProfile.lastName}, {selectedProfile.age}</h2>
              <div className="flex items-center gap-1 text-zinc-500 mt-1">
                <MapPin className="w-4 h-4" />
                <span>{selectedProfile.location}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setView('call')}
                className="p-3 bg-zinc-100 rounded-full text-zinc-700 hover:bg-zinc-200 transition-colors"
              >
                <Phone className="w-6 h-6" />
              </button>
              <button 
                onClick={() => setView('video')}
                className="p-3 bg-zinc-100 rounded-full text-zinc-700 hover:bg-zinc-200 transition-colors"
              >
                <Video className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-zinc-900">Hakkımda</h3>
            <p className="text-zinc-600 leading-relaxed">{selectedProfile.bio}</p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-zinc-900">Kişilik</h3>
            <p className="text-zinc-600 leading-relaxed">{selectedProfile.personality}</p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-zinc-900">İlgi Alanları</h3>
            <div className="flex flex-wrap gap-2">
              {selectedProfile.interests.map(interest => (
                <span key={interest} className="px-3 py-1 bg-rose-50 text-rose-600 rounded-full text-sm font-medium">
                  {interest}
                </span>
              ))}
            </div>
          </div>

          <button 
            onClick={() => openChat(selectedProfile)}
            className="w-full py-4 bg-rose-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-rose-200 hover:bg-rose-600 transition-colors flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-6 h-6" />
            Sohbet Et
          </button>
        </div>
      </div>
    );
  };

  const renderChatView = () => {
    if (!selectedProfile) return null;
    const profileMessages = messages[selectedProfile.id] || [];

    return (
      <div className="max-w-md mx-auto bg-zinc-50 min-h-screen shadow-xl flex flex-col">
        <header className="p-4 bg-white border-b border-zinc-100 flex items-center gap-3">
          <button onClick={() => setView('detail')} className="p-1">
            <ArrowLeft className="w-6 h-6 text-zinc-600" />
          </button>
          <div className="w-10 h-10 rounded-full overflow-hidden">
            <img src={selectedProfile.photos[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-zinc-900 leading-none">{selectedProfile.firstName}</h3>
            <span className="text-xs text-green-500 font-medium">Çevrimiçi</span>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setView('call')}><Phone className="w-5 h-5 text-zinc-400" /></button>
            <button onClick={() => setView('video')}><Video className="w-5 h-5 text-zinc-400" /></button>
          </div>
        </header>

        {mediaError && (
          <div className="m-4 bg-rose-50 border border-rose-100 p-3 rounded-xl text-xs text-rose-600 flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <p className="flex-1">{mediaError}</p>
            <button onClick={() => setMediaError(null)} className="p-1 hover:bg-rose-100 rounded-full">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {profileMessages.length === 0 && (
            <div className="text-center py-10 text-zinc-400 text-sm">
              Sohbeti başlatmak için bir şeyler yaz...
            </div>
          )}
          {profileMessages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="relative group max-w-[80%]">
                <div 
                  onClick={() => setActiveReactionPicker(activeReactionPicker === msg.id ? null : msg.id)}
                  className={`p-3 rounded-2xl text-sm cursor-pointer transition-all ${
                    msg.sender === 'user' 
                      ? 'bg-rose-500 text-white rounded-tr-none' 
                      : 'bg-white text-zinc-800 shadow-sm rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Reactions Display */}
                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                  <div className={`absolute -bottom-3 ${msg.sender === 'user' ? 'right-0' : 'left-0'} flex gap-1 bg-white border border-zinc-100 rounded-full px-1.5 py-0.5 shadow-sm z-10`}>
                    {Object.entries(msg.reactions).map(([emoji, count]) => (
                      <span key={emoji} className="text-[10px]">{emoji}</span>
                    ))}
                  </div>
                )}

                {/* Reaction Picker */}
                <AnimatePresence>
                  {activeReactionPicker === msg.id && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: 10 }}
                      className={`absolute -top-12 ${msg.sender === 'user' ? 'right-0' : 'left-0'} bg-white border border-zinc-100 rounded-full p-1.5 shadow-xl flex gap-1 z-30`}
                    >
                      {EMOJIS.map(emoji => (
                        <button 
                          key={emoji}
                          onClick={() => toggleReaction(msg.id, emoji)}
                          className="hover:scale-125 transition-transform p-1"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Status and Timestamp */}
              <div className={`flex items-center gap-1 mt-1 px-1 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <span className="text-[10px] text-zinc-400">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.sender === 'user' && (
                  <span className="text-zinc-400">
                    {msg.status === 'read' ? (
                      <CheckCheck className="w-3 h-3 text-blue-500" />
                    ) : msg.status === 'delivered' ? (
                      <CheckCheck className="w-3 h-3" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                  </span>
                )}
                {msg.sender === 'ai' && (
                  <div className="flex gap-1 ml-2">
                    <button 
                      onClick={() => handleFeedback(msg.id, 'up')}
                      className={`p-0.5 rounded hover:bg-zinc-200 transition-colors ${msg.feedback === 'up' ? 'text-green-500' : 'text-zinc-400'}`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button 
                      onClick={() => handleFeedback(msg.id, 'down')}
                      className={`p-0.5 rounded hover:bg-zinc-200 transition-colors ${msg.feedback === 'down' ? 'text-rose-500' : 'text-zinc-400'}`}
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
                <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-zinc-100 flex gap-2 items-center">
          <button 
            onClick={toggleListening}
            className={`p-2 rounded-full transition-colors ${isListening ? 'bg-rose-100 text-rose-500 animate-pulse' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
            title={isListening ? 'Dinleniyor...' : 'Sesle yaz'}
          >
            {isListening ? <Mic className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={isListening ? "Dinleniyor..." : "Mesajını yaz..."}
            className="flex-1 bg-zinc-100 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none"
          />
          <button 
            onClick={handleSendMessage}
            disabled={!inputText.trim()}
            className="p-2 bg-rose-500 text-white rounded-full disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  const renderCallView = (isVideo: boolean) => {
    if (!selectedProfile) return null;
    return (
      <div className="max-w-md mx-auto bg-zinc-900 min-h-screen shadow-xl flex flex-col items-center justify-between p-10 text-white relative overflow-hidden">
        {mediaError && (
          <div className="z-50 absolute top-4 left-4 right-4 bg-rose-500/90 backdrop-blur-md p-3 rounded-xl text-xs text-white flex items-center gap-2 shadow-lg">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <p>{mediaError}</p>
          </div>
        )}
        {/* Reconnecting Overlay */}
        <AnimatePresence>
          {isReconnecting && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 border border-white/10"
            >
              <Loader2 className="w-4 h-4 text-rose-500 animate-spin" />
              <span className="text-sm font-medium text-white">Bağlantı zayıf, yeniden bağlanılıyor...</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Background Video/Photo */}
        <div className="absolute inset-0 z-0">
          <img 
            src={selectedProfile.photos[0]} 
            className={`w-full h-full object-cover transition-all duration-1000 ${isCallActive ? 'scale-110 blur-none' : 'scale-100 blur-xl opacity-50'} ${isReconnecting ? 'grayscale-[50%] blur-sm' : ''}`} 
            alt="" 
            referrerPolicy="no-referrer"
          />
          {isCallActive && (
            <div className="absolute inset-0 bg-black/20" />
          )}
        </div>
        
        <div className="z-10 text-center mt-20">
          {!isCallActive ? (
            <>
              <div className="w-32 h-32 rounded-full overflow-hidden mx-auto border-4 border-rose-500/30 mb-6 relative">
                <img src={selectedProfile.photos[0]} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-rose-500/20 animate-pulse" />
              </div>
              <h2 className="text-3xl font-bold">{selectedProfile.firstName}</h2>
              <p className="text-rose-400 font-medium animate-pulse mt-2">Aranıyor...</p>
            </>
          ) : (
            <div className="absolute top-10 left-0 right-0 text-center">
              <h2 className="text-xl font-bold">{selectedProfile.firstName}</h2>
              <p className="text-sm text-white/70">{formatTime(callTimer)}</p>
            </div>
          )}
        </div>

        {/* User Video Preview */}
        <div className={`z-20 absolute transition-all duration-500 ${isCallActive ? 'bottom-32 right-6 w-28 h-40' : 'bottom-40 right-1/2 translate-x-1/2 w-32 h-48'} bg-zinc-800 rounded-2xl border-2 border-white/20 overflow-hidden shadow-2xl ${isReconnecting ? 'opacity-50 grayscale-[50%]' : ''}`}>
          {isVideo ? (
            <video 
              ref={userVideoRef} 
              autoPlay 
              muted 
              playsInline 
              className="w-full h-full object-cover mirror"
              style={{ transform: 'scaleX(-1)' }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-zinc-700">
              <User className="w-10 h-10 text-zinc-500" />
            </div>
          )}
        </div>

        <div className="z-10 flex gap-6 mb-10">
          <button className="p-4 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 transition-colors">
            <MicOff className="w-6 h-6" />
          </button>
          <button 
            onClick={endCall}
            className="p-4 bg-rose-500 rounded-full hover:bg-rose-600 transition-transform active:scale-90"
          >
            <X className="w-8 h-8" />
          </button>
          <button className="p-4 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 transition-colors">
            {isVideo ? <VideoOff className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
          </button>
        </div>
      </div>
    );
  };

  const renderMyProfile = () => (
    <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl flex flex-col">
      <header className="p-4 border-b border-zinc-100 flex items-center gap-3 sticky top-0 bg-white/80 backdrop-blur-md z-10">
        <button onClick={() => setView('list')} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
          <ArrowLeft className="w-6 h-6 text-zinc-600" />
        </button>
        <h2 className="text-xl font-bold text-zinc-900">Profilim</h2>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* Profile Photo */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-zinc-50 shadow-lg">
            <img 
              src={userProfile.photos?.[0] || 'https://picsum.photos/seed/user/400/400'} 
              alt="Profile" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handlePhotoUpload}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 left-0 right-0 bg-black/50 text-white py-1.5 text-xs font-medium flex items-center justify-center gap-1 hover:bg-black/60 transition-colors"
            >
              <Camera className="w-3 h-3" />
              Düzenle
            </button>
          </div>
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">İsim</label>
            <input 
              type="text" 
              value={userProfile.firstName || ''}
              onChange={(e) => setUserProfile(prev => ({ ...prev, firstName: e.target.value }))}
              className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all"
              placeholder="İsminiz"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Yaş</label>
              <input 
                type="number" 
                value={userProfile.age || ''}
                onChange={(e) => setUserProfile(prev => ({ ...prev, age: parseInt(e.target.value) || undefined }))}
                className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all"
                placeholder="Yaşınız"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Konum</label>
              <input 
                type="text" 
                value={userProfile.location || ''}
                onChange={(e) => setUserProfile(prev => ({ ...prev, location: e.target.value }))}
                className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all"
                placeholder="Şehir"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Hakkımda</label>
            <textarea 
              value={userProfile.bio || ''}
              onChange={(e) => setUserProfile(prev => ({ ...prev, bio: e.target.value }))}
              rows={4}
              className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all resize-none"
              placeholder="Kendinizden bahsedin..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Kişilik</label>
            <input 
              type="text" 
              value={userProfile.personality || ''}
              onChange={(e) => setUserProfile(prev => ({ ...prev, personality: e.target.value }))}
              className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all"
              placeholder="Kişilik özellikleriniz..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">İlgi Alanları (Virgülle ayırın)</label>
            <input 
              type="text" 
              value={userProfile.interests?.join(', ') || ''}
              onChange={(e) => setUserProfile(prev => ({ ...prev, interests: e.target.value.split(',').map(i => i.trim()).filter(Boolean) }))}
              className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all"
              placeholder="Müzik, Spor, Kitap..."
            />
          </div>
        </div>

        <button 
          onClick={() => setView('list')}
          className="w-full py-4 bg-rose-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-rose-500/30 hover:bg-rose-600 hover:shadow-rose-500/40 transition-all active:scale-[0.98]"
        >
          Kaydet
        </button>
      </div>
    </div>
  );

  return (
    <div className="bg-zinc-100 min-h-screen font-sans selection:bg-rose-100 selection:text-rose-600">
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {view === 'list' && renderListView()}
          {view === 'detail' && renderDetailView()}
          {view === 'chat' && renderChatView()}
          {view === 'call' && renderCallView(false)}
          {view === 'video' && renderCallView(true)}
          {view === 'my-profile' && renderMyProfile()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
