import React, { useState, useRef, useEffect } from "react";
import { motion, useDragControls } from "framer-motion";
import { X, Minimize2, Maximize2, Move, Monitor, Play, Pause, RefreshCw } from "lucide-react";

interface DraggableScreenProps {
  deviceId: string;
  deviceName: string;
  fps: number;
  bitrate: number;
  onClose: () => void;
}

export const DraggableScreen: React.FC<DraggableScreenProps> = ({
  deviceId,
  deviceName,
  fps,
  bitrate,
  onClose
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [size, setSize] = useState({ width: 400, height: 700 });
  const [isResizing, setIsResizing] = useState(false);
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [isPaused, setIsPaused] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [currentFps, setCurrentFps] = useState(0);
  
  const windowRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const videoRef = useRef<HTMLVideoElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const mediaSourceRef = useRef<MediaSource | null>(null);
  const sourceBufferRef = useRef<SourceBuffer | null>(null);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(Date.now());

  // Функция подключения к WebSocket
  const connectWebSocket = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }

    try {
      const wsUrl = `ws://localhost:8000/api/devices/ws/stream/${deviceId}?fps=${fps}&bitrate=${bitrate}`;
      console.log('Connecting to:', wsUrl);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        console.log(`✅ WebSocket connected for device ${deviceId}`);
        setStreamStatus('connected');
        setRetryCount(0);
        
        // Инициализируем MediaSource
        initMediaSource();
      };

      ws.onmessage = (event) => {
        if (videoRef.current && !isPaused) {
          try {
            const arrayBuffer = event.data;
            
            // Если у нас есть SourceBuffer, добавляем данные
            if (sourceBufferRef.current && !sourceBufferRef.current.updating) {
              sourceBufferRef.current.appendBuffer(arrayBuffer);
              
              // Подсчет FPS
              frameCountRef.current++;
              const now = Date.now();
              if (now - lastTimeRef.current >= 1000) {
                setCurrentFps(frameCountRef.current);
                frameCountRef.current = 0;
                lastTimeRef.current = now;
              }
            } else {
              // Fallback: создаем Blob и обновляем видео
              const blob = new Blob([arrayBuffer], { type: 'video/mp4' });
              const url = URL.createObjectURL(blob);
              
              if (videoRef.current) {
                videoRef.current.src = url;
                videoRef.current.play().catch(err => console.error('Play error:', err));
              }
              
              setTimeout(() => URL.revokeObjectURL(url), 100);
            }
          } catch (err) {
            console.error('Error processing video frame:', err);
          }
        }
      };

      ws.onerror = (error) => {
        console.error(`WebSocket error for device ${deviceId}:`, error);
        setStreamStatus('error');
      };

      ws.onclose = () => {
        console.log(`WebSocket closed for device ${deviceId}`);
        if (streamStatus === 'connected' && retryCount < 3) {
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
            connectWebSocket();
          }, 2000 * (retryCount + 1));
        }
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      setStreamStatus('error');
    }
  };

  // Инициализация MediaSource для плавного видео
  const initMediaSource = () => {
    if (!videoRef.current) return;
    
    const mediaSource = new MediaSource();
    mediaSourceRef.current = mediaSource;
    videoRef.current.src = URL.createObjectURL(mediaSource);
    
    mediaSource.addEventListener('sourceopen', () => {
      try {
        const sourceBuffer = mediaSource.addSourceBuffer('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');
        sourceBufferRef.current = sourceBuffer;
        
        sourceBuffer.addEventListener('updateend', () => {
          // Удаляем старые данные, чтобы не накапливались
          if (sourceBuffer.buffered.length > 0) {
            const bufferedEnd = sourceBuffer.buffered.end(sourceBuffer.buffered.length - 1);
            if (bufferedEnd > 2) { // Храним только последние 2 секунды
              sourceBuffer.remove(0, bufferedEnd - 2);
            }
          }
        });
      } catch (e) {
        console.error('Error adding source buffer:', e);
      }
    });
  };

  useEffect(() => {
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (mediaSourceRef.current && mediaSourceRef.current.readyState === 'open') {
        mediaSourceRef.current.endOfStream();
      }
    };
  }, [deviceId, fps, bitrate]);

  // Обработчик ресайза
  const startResize = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    setIsResizing(true);
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = size.width;
    const startHeight = size.height;
    const startPosX = position.x;
    const startPosY = position.y;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startPosX;
      let newY = startPosY;

      if (direction.includes('e')) {
        newWidth = Math.max(300, startWidth + dx);
      }
      if (direction.includes('s')) {
        newHeight = Math.max(500, startHeight + dy);
      }
      if (direction.includes('w')) {
        newWidth = Math.max(300, startWidth - dx);
        newX = startPosX + dx;
      }
      if (direction.includes('n')) {
        newHeight = Math.max(500, startHeight - dy);
        newY = startPosY + dy;
      }

      setSize({ width: newWidth, height: newHeight });
      setPosition({ x: newX, y: newY });
    };

    const onMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleRetry = () => {
    setStreamStatus('connecting');
    setRetryCount(0);
    connectWebSocket();
  };

  if (isMinimized) {
    return (
      <motion.div
        drag
        dragControls={dragControls}
        dragMomentum={false}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="fixed z-50"
        style={{ x: position.x, y: position.y }}
      >
        <div className="bg-[#0A0A0F] rounded-lg border border-green-500/30 shadow-2xl overflow-hidden">
          <div className="px-3 py-2 bg-gradient-to-r from-gray-900 to-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                streamStatus === 'connected' ? 'bg-green-500 animate-pulse' : 
                streamStatus === 'connecting' ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
              <span className="text-xs font-mono text-white truncate max-w-[100px]">{deviceName}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(false)}
                className="p-1 hover:bg-gray-700 rounded transition-colors"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
              <button
                onClick={onClose}
                className="p-1 hover:bg-red-500/20 hover:text-red-500 rounded transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="px-3 py-2 bg-black/50 text-[10px] font-mono text-gray-400 flex justify-between">
            <span>{currentFps}FPS</span>
            <span>{bitrate}Mbps</span>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={windowRef}
      drag
      dragControls={dragControls}
      dragMomentum={false}
      dragListener={false}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed z-50 shadow-2xl"
      style={{
        x: position.x,
        y: position.y,
        width: size.width,
        height: size.height,
      }}
    >
      <div className="relative w-full h-full bg-black rounded-xl border-2 border-green-500/30 overflow-hidden">
        {/* Заголовок */}
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-r from-gray-900 to-gray-800 cursor-move flex items-center justify-between px-3 z-20"
        >
          <div className="flex items-center gap-2">
            <Move className="w-3.5 h-3.5 text-gray-400" />
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                streamStatus === 'connected' ? 'bg-green-500 animate-pulse' : 
                streamStatus === 'connecting' ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
              <span className="text-xs font-mono text-white">{deviceName}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-mono text-gray-400 mr-2">
              {currentFps}FPS | {bitrate}Mbps
            </span>
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
              title={isPaused ? "Resume" : "Pause"}
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-red-500/20 hover:text-red-500 rounded-lg transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Контент - видео с телефона */}
        <div className="w-full h-full pt-10 bg-black flex items-center justify-center overflow-hidden">
          {streamStatus === 'connected' ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain"
              />
              
              {/* Оверлей с информацией */}
              <div className="absolute top-12 left-3 flex items-center gap-2 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-mono text-white z-10">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                <span>LIVE</span>
                <span className="text-gray-400">|</span>
                <span>{currentFps} FPS</span>
              </div>

              {/* Кнопка полноэкранного режима */}
              <button
                onClick={() => {
                  if (videoRef.current) {
                    if (videoRef.current.requestFullscreen) {
                      videoRef.current.requestFullscreen();
                    }
                  }
                }}
                className="absolute top-12 right-3 bg-black/50 backdrop-blur-sm p-1.5 rounded-lg hover:bg-black/70 transition-colors z-10"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : streamStatus === 'connecting' ? (
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin mb-4 mx-auto" />
              <p className="text-sm font-mono text-gray-400">Подключение к устройству...</p>
              <p className="text-xs font-mono text-gray-600 mt-2">{deviceName}</p>
            </div>
          ) : (
            <div className="text-center p-6">
              <Monitor className="w-16 h-16 text-red-500/50 mx-auto mb-4" />
              <p className="text-sm font-mono text-red-500 mb-2">Ошибка подключения</p>
              <p className="text-xs font-mono text-gray-500 mb-4">
                Убедитесь что устройство подключено<br />
                и ADB сервер запущен
              </p>
              <button
                onClick={handleRetry}
                className="px-4 py-2 bg-blue-600/20 text-blue-400 rounded-lg text-xs font-mono hover:bg-blue-600/30 transition-colors flex items-center gap-2 mx-auto"
              >
                <RefreshCw className="w-3 h-3" />
                Повторить
              </button>
            </div>
          )}
        </div>

        {/* Рамки ресайза */}
        <div className="absolute top-0 left-0 w-2 h-full cursor-w resize-x hover:bg-green-500/20 transition-colors z-30" onMouseDown={(e) => startResize(e, 'w')} />
        <div className="absolute top-0 right-0 w-2 h-full cursor-e resize-x hover:bg-green-500/20 transition-colors z-30" onMouseDown={(e) => startResize(e, 'e')} />
        <div className="absolute top-0 left-0 w-full h-2 cursor-n resize-y hover:bg-green-500/20 transition-colors z-30" onMouseDown={(e) => startResize(e, 'n')} />
        <div className="absolute bottom-0 left-0 w-full h-2 cursor-s resize-y hover:bg-green-500/20 transition-colors z-30" onMouseDown={(e) => startResize(e, 's')} />
        <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-30" onMouseDown={(e) => startResize(e, 'se')}>
          <div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-green-500/50" />
        </div>
      </div>
    </motion.div>
  );
};