import React, { useState, useRef, useCallback, useEffect } from 'react';
import { 
  FiX, FiRotateCw, FiRotateCcw, FiZoomIn, FiZoomOut, 
  FiCheck, FiRefreshCw, FiCircle, FiSquare,
  FiSun, FiDroplet
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

const ImageCropModal = ({ isOpen, onClose, imageUrl, onCropComplete }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cropShape, setCropShape] = useState('circle');
  const [filters, setFilters] = useState({
    brightness: 100,
    contrast: 100,
    saturation: 100
  });
  
  const cropSize = 200;
  
  useEffect(() => {
    if (imageUrl && isOpen) {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        // Center the image
        setPosition({ x: 0, y: 0 });
        setZoom(1);
        setRotation(0);
      };
      img.src = imageUrl;
    }
  }, [imageUrl, isOpen]);
  
  useEffect(() => {
    if (image) {
      drawCanvas();
    }
  }, [image, zoom, rotation, position, filters]);
  
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    
    const ctx = canvas.getContext('2d');
    const size = 400;
    canvas.width = size;
    canvas.height = size;
    
    // Clear canvas
    ctx.clearRect(0, 0, size, size);
    
    // Fill background
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, size, size);
    
    // Save state
    ctx.save();
    
    // Move to center
    ctx.translate(size / 2 + position.x, size / 2 + position.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom, zoom);
    
    // Apply filters
    ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`;
    
    // Draw image centered
    const scale = Math.max(size / image.width, size / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    
    // Restore state
    ctx.restore();
    
    // Draw crop overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, size, size);
    
    // Clear crop area
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    
    if (cropShape === 'circle') {
      ctx.arc(size / 2, size / 2, cropSize / 2, 0, Math.PI * 2);
    } else {
      ctx.rect((size - cropSize) / 2, (size - cropSize) / 2, cropSize, cropSize);
    }
    ctx.fill();
    
    // Draw crop border
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    if (cropShape === 'circle') {
      ctx.arc(size / 2, size / 2, cropSize / 2, 0, Math.PI * 2);
    } else {
      ctx.rect((size - cropSize) / 2, (size - cropSize) / 2, cropSize, cropSize);
    }
    ctx.stroke();
  }, [image, zoom, rotation, position, filters, cropShape]);
  
  const handleMouseDown = (e) => {
    setIsDragging(true);
    const rect = canvasRef.current.getBoundingClientRect();
    setDragStart({
      x: e.clientX - rect.left - position.x,
      y: e.clientY - rect.top - position.y
    });
  };
  
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setPosition({
      x: e.clientX - rect.left - dragStart.x,
      y: e.clientY - rect.top - dragStart.y
    });
  };
  
  const handleMouseUp = () => {
    setIsDragging(false);
  };
  
  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom(prev => Math.max(0.5, Math.min(3, prev + delta)));
  };
  
  const handleCropComplete = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const outputSize = 256;
    
    canvas.width = outputSize;
    canvas.height = outputSize;
    
    // Create circular clip if needed
    if (cropShape === 'circle') {
      ctx.beginPath();
      ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
      ctx.clip();
    }
    
    // Draw the cropped area
    const sourceCanvas = canvasRef.current;
    const sourceSize = 400;
    const cropX = (sourceSize - cropSize) / 2;
    const cropY = (sourceSize - cropSize) / 2;
    
    ctx.drawImage(
      sourceCanvas,
      cropX, cropY, cropSize, cropSize,
      0, 0, outputSize, outputSize
    );
    
    const croppedImage = canvas.toDataURL('image/png', 0.9);
    onCropComplete(croppedImage);
  };
  
  const resetAll = () => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
    setFilters({ brightness: 100, contrast: 100, saturation: 100 });
  };
  
  if (!isOpen) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-xl shadow-2xl max-w-3xl w-full overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">تعديل الصورة الشخصية</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FiX className="text-xl text-gray-600" />
            </button>
          </div>
          
          <div className="flex flex-col md:flex-row">
            {/* Canvas Area */}
            <div className="flex-1 p-6 bg-gray-900 flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="cursor-move rounded-lg"
                style={{ maxWidth: '100%', height: 'auto' }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
              />
            </div>
            
            {/* Controls */}
            <div className="w-full md:w-72 p-4 bg-gray-50 space-y-6">
              {/* Shape Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">شكل القص</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCropShape('circle')}
                    className={`flex-1 p-3 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                      cropShape === 'circle' ? 'bg-blue-100 text-blue-600 border-2 border-blue-500' : 'bg-white border border-gray-300'
                    }`}
                  >
                    <FiCircle /> دائري
                  </button>
                  <button
                    onClick={() => setCropShape('square')}
                    className={`flex-1 p-3 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                      cropShape === 'square' ? 'bg-blue-100 text-blue-600 border-2 border-blue-500' : 'bg-white border border-gray-300'
                    }`}
                  >
                    <FiSquare /> مربع
                  </button>
                </div>
              </div>
              
              {/* Zoom */}
              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                  <span>التكبير</span>
                  <span>{Math.round(zoom * 100)}%</span>
                </label>
                <div className="flex items-center gap-2">
                  <button onClick={() => setZoom(prev => Math.max(0.5, prev - 0.1))} className="p-2 bg-white rounded border hover:bg-gray-100">
                    <FiZoomOut />
                  </button>
                  <input
                    type="range"
                    min="50"
                    max="300"
                    value={zoom * 100}
                    onChange={(e) => setZoom(parseInt(e.target.value) / 100)}
                    className="flex-1"
                  />
                  <button onClick={() => setZoom(prev => Math.min(3, prev + 0.1))} className="p-2 bg-white rounded border hover:bg-gray-100">
                    <FiZoomIn />
                  </button>
                </div>
              </div>
              
              {/* Rotation */}
              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                  <span>الدوران</span>
                  <span>{rotation}°</span>
                </label>
                <div className="flex items-center gap-2">
                  <button onClick={() => setRotation(prev => prev - 90)} className="p-2 bg-white rounded border hover:bg-gray-100">
                    <FiRotateCcw />
                  </button>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(parseInt(e.target.value))}
                    className="flex-1"
                  />
                  <button onClick={() => setRotation(prev => prev + 90)} className="p-2 bg-white rounded border hover:bg-gray-100">
                    <FiRotateCw />
                  </button>
                </div>
              </div>
              
              {/* Brightness */}
              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                  <span className="flex items-center gap-1"><FiSun /> السطوع</span>
                  <span>{filters.brightness}%</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.brightness}
                  onChange={(e) => setFilters(prev => ({ ...prev, brightness: parseInt(e.target.value) }))}
                  className="w-full"
                />
              </div>
              
              {/* Contrast */}
              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                  <span className="flex items-center gap-1"><FiDroplet /> التباين</span>
                  <span>{filters.contrast}%</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.contrast}
                  onChange={(e) => setFilters(prev => ({ ...prev, contrast: parseInt(e.target.value) }))}
                  className="w-full"
                />
              </div>
              
              {/* Reset */}
              <button
                onClick={resetAll}
                className="w-full p-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center justify-center gap-2"
              >
                <FiRefreshCw /> إعادة تعيين
              </button>
            </div>
          </div>
          
          {/* Footer */}
          <div className="flex justify-end gap-3 p-4 border-t border-gray-200 bg-gray-50">
            <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
              إلغاء
            </button>
            <button
              onClick={handleCropComplete}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <FiCheck /> تطبيق
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ImageCropModal;
