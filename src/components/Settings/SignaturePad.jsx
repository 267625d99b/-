import React, { useRef, useState, useEffect } from 'react';
import { 
  FiX, FiCheck, FiTrash2, FiEdit3, FiDownload,
  FiDroplet, FiMinus, FiPlus
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

const SignaturePad = ({ isOpen, onClose, onSave, existingSignature }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#1e3a5f');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);
  
  const colors = [
    { name: 'أزرق داكن', value: '#1e3a5f' },
    { name: 'أسود', value: '#000000' },
    { name: 'أزرق', value: '#2563eb' },
    { name: 'أخضر', value: '#059669' },
    { name: 'بنفسجي', value: '#7c3aed' }
  ];
  
  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      // Set canvas size
      canvas.width = 500;
      canvas.height = 200;
      
      // Fill with white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw guide line
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(50, 150);
      ctx.lineTo(450, 150);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Load existing signature if available
      if (existingSignature) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          setHasDrawn(true);
        };
        img.src = existingSignature;
      }
    }
  }, [isOpen, existingSignature]);
  
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    setIsDrawing(true);
    setHasDrawn(true);
  };
  
  const draw = (e) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  
  const stopDrawing = () => {
    setIsDrawing(false);
  };
  
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Redraw guide line
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(50, 150);
    ctx.lineTo(450, 150);
    ctx.stroke();
    ctx.setLineDash([]);
    
    setHasDrawn(false);
  };
  
  const handleSave = () => {
    if (!hasDrawn) return;
    
    const canvas = canvasRef.current;
    const signatureData = canvas.toDataURL('image/png');
    onSave(signatureData);
  };
  
  const downloadSignature = () => {
    if (!hasDrawn) return;
    
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = 'signature.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  
  if (!isOpen) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <FiEdit3 className="text-purple-600" />
              التوقيع الإلكتروني
            </h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FiX className="text-xl text-gray-600" />
            </button>
          </div>
          
          <div className="p-6">
            {/* Instructions */}
            <p className="text-sm text-gray-600 mb-4 text-center">
              ارسم توقيعك باستخدام الماوس أو شاشة اللمس
            </p>
            
            {/* Canvas */}
            <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white">
              <canvas
                ref={canvasRef}
                className="w-full cursor-crosshair touch-none"
                style={{ height: '200px' }}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
            </div>
            
            {/* Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              {/* Colors */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 flex items-center gap-1">
                  <FiDroplet /> اللون:
                </span>
                <div className="flex gap-1">
                  {colors.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setStrokeColor(color.value)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        strokeColor === color.value ? 'border-gray-800 scale-110' : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                    />
                  ))}
                </div>
              </div>
              
              {/* Stroke Width */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">السُمك:</span>
                <button
                  onClick={() => setStrokeWidth(prev => Math.max(1, prev - 1))}
                  className="p-1 bg-gray-100 rounded hover:bg-gray-200"
                >
                  <FiMinus />
                </button>
                <span className="w-8 text-center font-medium">{strokeWidth}</span>
                <button
                  onClick={() => setStrokeWidth(prev => Math.min(10, prev + 1))}
                  className="p-1 bg-gray-100 rounded hover:bg-gray-200"
                >
                  <FiPlus />
                </button>
              </div>
              
              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={clearCanvas}
                  className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 flex items-center gap-1 text-sm"
                >
                  <FiTrash2 /> مسح
                </button>
                <button
                  onClick={downloadSignature}
                  disabled={!hasDrawn}
                  className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 flex items-center gap-1 text-sm disabled:opacity-50"
                >
                  <FiDownload /> تحميل
                </button>
              </div>
            </div>
          </div>
          
          {/* Footer */}
          <div className="flex justify-end gap-3 p-4 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              إلغاء
            </button>
            <button
              onClick={handleSave}
              disabled={!hasDrawn}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              <FiCheck /> حفظ التوقيع
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SignaturePad;
