import React, { useRef, useState, useEffect } from 'react';
import { ImageFile, FaceLandmarks } from '../types';
import { getClickedFeature, FeatureName } from '../services/faceLandmarkService';

interface ImageUploadProps {
  onImageSelected: (image: ImageFile) => void;
  selectedImage: ImageFile | null;
  landmarks: FaceLandmarks | null;
  onFeatureClick: (feature: FeatureName) => void;
  isDetecting: boolean;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ 
  onImageSelected, 
  selectedImage, 
  landmarks,
  onFeatureClick,
  isDetecting
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredFeature, setHoveredFeature] = useState<FeatureName | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      const base64Data = result.split(',')[1];
      
      onImageSelected({
        data: base64Data,
        mimeType: file.type,
        previewUrl: result
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Draw landmarks on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    const container = containerRef.current;

    if (!canvas || !img || !container || !landmarks || !selectedImage) {
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Helper to calculate render dimensions of object-contain image
    const updateCanvas = () => {
      const containerRect = container.getBoundingClientRect();
      canvas.width = containerRect.width;
      canvas.height = containerRect.height;

      const imgRatio = img.naturalWidth / img.naturalHeight;
      const containerRatio = containerRect.width / containerRect.height;
      
      let renderWidth, renderHeight, offsetX, offsetY;

      if (containerRatio > imgRatio) {
        // Vertical fit
        renderHeight = containerRect.height;
        renderWidth = renderHeight * imgRatio;
        offsetX = (containerRect.width - renderWidth) / 2;
        offsetY = 0;
      } else {
        // Horizontal fit
        renderWidth = containerRect.width;
        renderHeight = renderWidth / imgRatio;
        offsetX = 0;
        offsetY = (containerRect.height - renderHeight) / 2;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw connections or key points
      // We will draw a subtle mesh or key points for eyes, nose, lips
      ctx.fillStyle = 'rgba(6, 182, 212, 0.6)'; // Brand-500 equivalent with opacity
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.3)';
      
      // Filter key landmarks for cleaner look (Face Mesh has 468 points)
      // Just drawing all points as tiny dots
      landmarks.landmarks.forEach((point, index) => {
        // Skip some points to improve performance and look
        if (index % 3 !== 0) return;

        const x = offsetX + point.x * renderWidth;
        const y = offsetY + point.y * renderHeight;

        ctx.beginPath();
        ctx.arc(x, y, 1, 0, 2 * Math.PI);
        ctx.fill();
      });
      
      // Highlight hovered area if any
      if (hoveredFeature) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        
        let centerIndex = 1; // nose
        if (hoveredFeature === 'eyes') centerIndex = 468; // left eye approx
        if (hoveredFeature === 'lips') centerIndex = 13;
        
        const p = landmarks.landmarks[centerIndex];
        const cx = offsetX + p.x * renderWidth;
        const cy = offsetY + p.y * renderHeight;
        
        ctx.beginPath();
        ctx.arc(cx, cy, renderWidth * 0.15, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fill();
      }
    };

    updateCanvas();
    window.addEventListener('resize', updateCanvas);
    return () => window.removeEventListener('resize', updateCanvas);
  }, [landmarks, selectedImage, hoveredFeature]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!landmarks || !imageRef.current || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert to normalized coordinates
    const img = imageRef.current;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const containerRatio = rect.width / rect.height;
    
    let renderWidth, renderHeight, offsetX, offsetY;

    if (containerRatio > imgRatio) {
      renderHeight = rect.height;
      renderWidth = renderHeight * imgRatio;
      offsetX = (rect.width - renderWidth) / 2;
      offsetY = 0;
    } else {
      renderWidth = rect.width;
      renderHeight = renderWidth / imgRatio;
      offsetX = 0;
      offsetY = (rect.height - renderHeight) / 2;
    }

    const normX = (clickX - offsetX) / renderWidth;
    const normY = (clickY - offsetY) / renderHeight;

    const feature = getClickedFeature(normX, normY, landmarks);
    if (feature) {
      onFeatureClick(feature);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!landmarks || !imageRef.current || !containerRef.current) {
        setHoveredFeature(null);
        return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert to normalized coordinates
    const img = imageRef.current;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const containerRatio = rect.width / rect.height;
    
    let renderWidth, renderHeight, offsetX, offsetY;

    if (containerRatio > imgRatio) {
      renderHeight = rect.height;
      renderWidth = renderHeight * imgRatio;
      offsetX = (rect.width - renderWidth) / 2;
      offsetY = 0;
    } else {
      renderWidth = rect.width;
      renderHeight = renderWidth / imgRatio;
      offsetX = 0;
      offsetY = (rect.height - renderHeight) / 2;
    }

    const normX = (clickX - offsetX) / renderWidth;
    const normY = (clickY - offsetY) / renderHeight;

    const feature = getClickedFeature(normX, normY, landmarks);
    setHoveredFeature(feature);
  };

  return (
    <div className="w-full h-full min-h-[300px] flex flex-col" ref={containerRef}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      
      {selectedImage ? (
        <div className="relative group w-full h-full rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-900">
          <img 
            ref={imageRef}
            src={selectedImage.previewUrl} 
            alt="Original" 
            className="w-full h-full object-contain"
          />
          
          {/* Overlay Canvas for Landmarks */}
          <canvas 
            ref={canvasRef}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={() => setHoveredFeature(null)}
            className="absolute inset-0 cursor-crosshair z-10"
          />

          {isDetecting && (
             <div className="absolute top-2 right-2 bg-black/60 backdrop-blur px-3 py-1.5 rounded-full flex items-center space-x-2 border border-brand-500/30">
                <svg className="animate-spin h-3 w-3 text-brand-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-xs font-mono text-brand-100 uppercase tracking-wide">Scanning Face...</span>
             </div>
          )}

          {landmarks && !isDetecting && (
             <div className="absolute top-2 right-2 bg-brand-900/60 backdrop-blur px-3 py-1.5 rounded-full border border-brand-500/30">
                <span className="text-xs font-mono text-brand-300 uppercase tracking-wide flex items-center gap-1">
                   <span className="w-1.5 h-1.5 rounded-full bg-brand-400"></span>
                   Face Detected
                </span>
             </div>
          )}
          
          {/* Hover instructions */}
          {landmarks && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur px-3 py-1.5 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
              <span className="text-xs text-white/90">Click facial features for smart edits</span>
            </div>
          )}

          {/* Change Image button */}
          <div className="absolute top-2 left-2 z-20">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="bg-black/50 hover:bg-black/70 backdrop-blur text-white/80 p-2 rounded-lg border border-white/10 transition-colors"
              title="Change Image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            flex-1 flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed transition-all cursor-pointer
            ${isDragging 
              ? 'border-brand-500 bg-brand-500/10' 
              : 'border-slate-700 hover:border-brand-500/50 hover:bg-slate-800/50 bg-slate-800/30'}
          `}
        >
          <div className="w-16 h-16 mb-4 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <p className="text-lg font-medium text-slate-200 mb-1">Upload an Image</p>
          <p className="text-sm text-slate-400">Drag & drop or click to browse</p>
        </div>
      )}
    </div>
  );
};