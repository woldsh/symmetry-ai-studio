import React, { useState, useCallback, useEffect } from 'react';
import { ImageUpload } from './components/ImageUpload';
import { ResultViewer } from './components/ResultViewer';
import { Button } from './components/Button';
import { editImageWithGemini } from './services/geminiService';
import { initializeFaceLandmarker, detectLandmarks, FeatureName } from './services/faceLandmarkService';
import { ImageFile, AppStatus, AspectRatio, FaceLandmarks } from './types';

const QUICK_ACTIONS = [
  { id: 'symmetry', label: 'Fix Symmetry', prompt: 'Fix facial symmetry, make left and right sides balanced' },
  { id: 'redeye', label: 'Remove Red Eye', prompt: 'Remove red eye effect from the eyes' },
  { id: 'smile', label: 'Adjust Smile', prompt: 'Make the person smile naturally and warmly' },
  { id: 'nose', label: 'Reshape Nose', prompt: 'Slightly refine and reshape the nose for better balance' },
  { id: 'skin', label: 'Smooth Skin', prompt: 'Smooth skin texture, remove blemishes, maintain natural look' },
  { id: 'hair', label: 'Refine Hair', prompt: 'Refine hair details, adding texture and managing flyaways' },
  { id: 'color-correct', label: 'Auto Color', prompt: 'Automatically color correct the image, adjusting white balance, saturation, and vibrance for a natural look' },
  { id: 'bg-remove', label: 'Remove Background', prompt: 'Keep the subject exactly as is, but remove the background entirely, placing the subject on a solid white background' },
];

const FACE_SHAPE_OPTIONS = [
  { id: 'jawline', label: 'Sharp Jawline', prompt: 'define and sharpen the jawline for a more chiseled look' },
  { id: 'cheekbones', label: 'High Cheekbones', prompt: 'accentuate and lift the cheekbones' },
  { id: 'slim', label: 'Slim Face', prompt: 'subtly slim the face width for a more oval shape' },
  { id: 'chin', label: 'Refine Chin', prompt: 'refine the chin shape for better balance' },
];

const MAKEUP_OPTIONS = [
  { id: 'blush', label: 'Soft Blush', prompt: 'apply a subtle, rosy blush to the cheeks' },
  { id: 'eyeliner', label: 'Eyeliner', prompt: 'apply delicate black eyeliner to define the eyes' },
  { id: 'eyeshadow', label: 'Eyeshadow', prompt: 'apply soft, neutral eyeshadow' },
  { id: 'lipstick-nude', label: 'Nude Lip', prompt: 'apply a natural nude lipstick shade' },
  { id: 'lipstick-pink', label: 'Pink Lip', prompt: 'apply a soft pink lipstick' },
  { id: 'lipstick-red', label: 'Red Lip', prompt: 'apply a classic matte red lipstick' },
];

const CLOTHING_OPTIONS = [
  { id: 'suit', label: 'Business Suit', prompt: 'wearing a professional tailored business suit' },
  { id: 'casual', label: 'Casual Chic', prompt: 'wearing stylish casual streetwear, denim and cotton' },
  { id: 'evening', label: 'Evening Wear', prompt: 'wearing an elegant formal evening gown or tuxedo' },
  { id: 'military', label: 'Military Uniform', prompt: 'wearing a detailed formal military uniform' },
  { id: 'ethiopian', label: 'Ethiopian Traditional', prompt: 'wearing traditional Ethiopian Habesha cultural clothing with colorful woven Tibeb patterns' },
  { id: 'kimono', label: 'Kimono', prompt: 'wearing a traditional Japanese Kimono with intricate patterns' },
  { id: 'saree', label: 'Saree', prompt: 'wearing a beautiful traditional Indian Saree with embroidery' },
  { id: 'hanfu', label: 'Hanfu', prompt: 'wearing traditional Chinese Hanfu robes' },
  { id: 'leather', label: 'Leather Jacket', prompt: 'wearing a cool leather jacket and modern attire' },
  { id: 'cyberpunk', label: 'Techwear', prompt: 'wearing futuristic cyberpunk techwear with neon accents' },
];

const CLOTHING_COLOR_OPTIONS = [
  { id: 'black', label: 'Black', hex: '#000000', ring: 'ring-slate-500' },
  { id: 'white', label: 'White', hex: '#ffffff', ring: 'ring-slate-300' },
  { id: 'red', label: 'Red', hex: '#ef4444', ring: 'ring-red-500' },
  { id: 'blue', label: 'Blue', hex: '#3b82f6', ring: 'ring-blue-500' },
  { id: 'green', label: 'Green', hex: '#22c55e', ring: 'ring-green-500' },
  { id: 'yellow', label: 'Yellow', hex: '#eab308', ring: 'ring-yellow-500' },
  { id: 'purple', label: 'Purple', hex: '#a855f7', ring: 'ring-purple-500' },
  { id: 'pink', label: 'Pink', hex: '#ec4899', ring: 'ring-pink-500' },
];

const BACKGROUND_OPTIONS = [
  // Solid Colors
  { id: 'bg-white', label: 'White', prompt: 'a clean solid white background', type: 'color', hex: '#ffffff', ring: 'ring-slate-300' },
  { id: 'bg-black', label: 'Black', prompt: 'a clean solid black background', type: 'color', hex: '#000000', ring: 'ring-slate-600' },
  { id: 'bg-grey', label: 'Grey', prompt: 'a professional studio grey background', type: 'color', hex: '#64748b', ring: 'ring-slate-400' },
  { id: 'bg-blue', label: 'Blue', prompt: 'a solid royal blue background', type: 'color', hex: '#3b82f6', ring: 'ring-blue-500' },
  { id: 'bg-beige', label: 'Beige', prompt: 'a warm beige aesthetic background', type: 'color', hex: '#e7e5e4', ring: 'ring-orange-200' },
  // Scenes
  { id: 'office', label: 'Modern Office', prompt: 'a modern blurred office environment', type: 'scene' },
  { id: 'nature', label: 'Nature Park', prompt: 'a beautiful blurred nature park with greenery', type: 'scene' },
  { id: 'city', label: 'Urban City', prompt: 'an urban city street with bokeh lights', type: 'scene' },
  { id: 'luxury', label: 'Luxury Home', prompt: 'a luxury interior living room', type: 'scene' },
  { id: 'studio', label: 'Photo Studio', prompt: 'a professional photography studio backdrop with soft lighting', type: 'scene' },
  { id: 'beach', label: 'Sunny Beach', prompt: 'a sunny beach with ocean view', type: 'scene' },
  { id: 'abstract', label: 'Abstract', prompt: 'an artistic abstract colorful background', type: 'scene' },
];

const STYLE_PRESETS = [
  { id: 'none', label: 'Natural', prompt: '' },
  { id: 'vintage', label: 'Vintage', prompt: 'Apply a vintage film aesthetic with warm tones, slight grain, and a nostalgic feel' },
  { id: 'cinematic', label: 'Cinematic', prompt: 'Apply a cinematic movie look with dramatic lighting, deep shadows, and rich color grading' },
  { id: 'fairytale', label: 'Fairy Tale', prompt: 'Apply a dreamy fairy tale style with soft focus, ethereal lighting, and magical atmosphere' },
  { id: 'cyberpunk', label: 'Cyberpunk', prompt: 'Apply a cyberpunk style with neon lighting, cool blues and purples, and a futuristic vibe' },
  { id: 'oilpainting', label: 'Oil Painting', prompt: 'Transform into a classic oil painting with visible brushstrokes and rich texture' },
];

const ASPECT_RATIOS: AspectRatio[] = ['1:1', '3:4', '4:3', '16:9', '9:16'];

export default function App() {
  const [originalImage, setOriginalImage] = useState<ImageFile | null>(null);
  const [resultImage, setResultImage] = useState<ImageFile | null>(null);
  const [prompt, setPrompt] = useState('Make left and right hair of forehead same');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [selectedStyle, setSelectedStyle] = useState<string>('none');
  const [selectedFaceShape, setSelectedFaceShape] = useState<string | null>(null);
  const [selectedClothing, setSelectedClothing] = useState<string | null>(null);
  const [selectedClothingColor, setSelectedClothingColor] = useState<string | null>(null);
  const [selectedBackground, setSelectedBackground] = useState<string | null>(null);
  const [activeMakeup, setActiveMakeup] = useState<string[]>([]);
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [blurStrength, setBlurStrength] = useState<number>(0);
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  // Face Detection State
  const [landmarks, setLandmarks] = useState<FaceLandmarks | null>(null);
  const [isDetectingFace, setIsDetectingFace] = useState(false);

  // Initialize Face Landmarker on mount
  useEffect(() => {
    initializeFaceLandmarker().catch(err => console.error("Failed to load model", err));
  }, []);

  const handleImageSelected = useCallback(async (image: ImageFile) => {
    setOriginalImage(image);
    setResultImage(null); // Reset result when new image is uploaded
    setBrightness(0); // Reset brightness slider
    setContrast(0); // Reset contrast slider
    setBlurStrength(0); // Reset blur slider
    setSelectedStyle('none'); // Reset style
    setSelectedFaceShape(null); // Reset face shape
    setSelectedClothing(null); // Reset clothing
    setSelectedClothingColor(null); // Reset clothing color
    setSelectedBackground(null); // Reset background
    setActiveMakeup([]); // Reset makeup
    setStatus(AppStatus.IDLE);
    setErrorMessage('');
    setLandmarks(null);

    // Run face detection
    setIsDetectingFace(true);
    const img = new Image();
    img.src = image.previewUrl;
    img.onload = async () => {
      try {
        const results = await detectLandmarks(img);
        setLandmarks(results);
      } catch (e) {
        console.error("Detection failed", e);
      } finally {
        setIsDetectingFace(false);
      }
    };
  }, []);

  const handleQuickAction = (action: typeof QUICK_ACTIONS[0]) => {
    setPrompt(action.prompt);
    if (action.id === 'bg-remove') {
      setBlurStrength(0); // Disable blur for background removal as it conflicts
      setSelectedStyle('none'); // Often better to reset style for utility actions like BG remove
      setSelectedBackground(null); // Reset background selection to avoid conflicts
    }
  };

  const toggleMakeup = (id: string) => {
    setActiveMakeup(prev => {
      const isLipstick = id.startsWith('lipstick');
      
      if (isLipstick) {
        // If clicking the one already selected, remove it
        if (prev.includes(id)) {
          return prev.filter(item => item !== id);
        }
        // Otherwise remove any other lipstick and add this one
        const withoutLipstick = prev.filter(item => !item.startsWith('lipstick'));
        return [...withoutLipstick, id];
      }

      // Standard toggle for non-exclusive items
      return prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id];
    });
  };

  const handleFeatureClick = (feature: FeatureName) => {
    let newPrompt = prompt;
    switch(feature) {
      case 'nose':
        newPrompt = "Slightly refine and reshape the nose for better balance";
        break;
      case 'eyes':
        newPrompt = "Enhance the eyes, make them clearer and remove red eye";
        break;
      case 'lips':
        newPrompt = "Adjust the smile naturally";
        break;
      case 'eyebrows':
        newPrompt = "Groom and shape the eyebrows neatly";
        break;
      case 'face':
        newPrompt = "Smooth skin texture and remove blemishes";
        break;
    }
    setPrompt(newPrompt);
  };

  const handleGenerate = async () => {
    if (!originalImage) return;

    setStatus(AppStatus.PROCESSING);
    setErrorMessage('');

    try {
      // Build composite prompt
      let fullPrompt = prompt;

      // Add Face Shape
      if (selectedFaceShape) {
        const shapeOption = FACE_SHAPE_OPTIONS.find(o => o.id === selectedFaceShape);
        if (shapeOption) fullPrompt += `. Also, ${shapeOption.prompt}`;
      }

      // Add Makeup
      if (activeMakeup.length > 0) {
        const makeupPrompts = activeMakeup
          .map(id => MAKEUP_OPTIONS.find(o => o.id === id)?.prompt)
          .filter(Boolean);
        if (makeupPrompts.length > 0) {
          fullPrompt += `. Apply virtual makeup: ${makeupPrompts.join(', ')}`;
        }
      }

      // Add Clothing
      if (selectedClothing) {
        const clothingOption = CLOTHING_OPTIONS.find(o => o.id === selectedClothing);
        if (clothingOption) {
          // If color is also selected, inject it into the prompt
          if (selectedClothingColor) {
            const colorOption = CLOTHING_COLOR_OPTIONS.find(o => o.id === selectedClothingColor);
            if (colorOption) {
               // E.g. "wearing a red professional tailored business suit"
               // We simply append " in [color] color" to the clothing prompt for simplicity
               fullPrompt += `. Change clothing to ${clothingOption.prompt} in ${colorOption.label} color`;
            } else {
               fullPrompt += `. Change clothing to ${clothingOption.prompt}`;
            }
          } else {
            fullPrompt += `. Change clothing to ${clothingOption.prompt}`;
          }
        }
      } else if (selectedClothingColor) {
        // Only color selected
        const colorOption = CLOTHING_COLOR_OPTIONS.find(o => o.id === selectedClothingColor);
        if (colorOption) {
          fullPrompt += `. Change clothing color to ${colorOption.label}`;
        }
      }

      // Add Background
      if (selectedBackground) {
        const bgOption = BACKGROUND_OPTIONS.find(o => o.id === selectedBackground);
        if (bgOption) {
          // IMPORTANT: Enhanced prompt to preserve subject
          fullPrompt += `. Change the background to ${bgOption.prompt}. IMPORTANT: The original person/subject must remain in the foreground exactly as is. Do not remove the person.`;
        }
      }

      // Add Style
      const style = STYLE_PRESETS.find(s => s.id === selectedStyle);
      if (style && style.id !== 'none') {
        fullPrompt += `. ${style.prompt}`;
      }

      // Add Brightness
      if (brightness !== 0) {
        const adj = brightness > 0 ? 'brighter' : 'darker';
        fullPrompt += `. Adjust brightness to be ${Math.abs(brightness)}% ${adj}`;
      }

      // Add Contrast
      if (contrast !== 0) {
        const adj = contrast > 0 ? 'higher' : 'lower';
        fullPrompt += `. Adjust contrast to be ${Math.abs(contrast)}% ${adj}`;
      }

      // Add Blur
      if (blurStrength > 0) {
        fullPrompt += `. Apply a ${blurStrength}% gaussian blur to the background only, keeping the subject in sharp focus`;
      }

      const generatedData = await editImageWithGemini(
        originalImage.data,
        originalImage.mimeType,
        fullPrompt,
        aspectRatio
      );

      if (generatedData) {
        // Ensure the mimeType matches the output format (usually the same as input or PNG for transparency)
        // Gemini usually returns jpeg or png. We'll use png for resultViewer compatibility.
        setResultImage({
          data: generatedData,
          mimeType: 'image/png', 
          previewUrl: `data:image/png;base64,${generatedData}`
        });
        setStatus(AppStatus.SUCCESS);
      } else {
        setStatus(AppStatus.ERROR);
        setErrorMessage('Failed to generate image. Please try again.');
      }
    } catch (error) {
      console.error(error);
      setStatus(AppStatus.ERROR);
      setErrorMessage('An error occurred while communicating with the AI.');
    }
  };

  const handleDownload = () => {
    if (resultImage) {
      const link = document.createElement('a');
      link.href = resultImage.previewUrl;
      link.download = `symmetry-edit-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-brand-500/30">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="white" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Symmetry AI
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Main Work Area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[600px]">
          <div className="h-full flex flex-col space-y-4">
            <h2 className="text-lg font-semibold text-slate-300 flex items-center">
              <span className="w-2 h-2 rounded-full bg-brand-500 mr-2"></span>
              Original Image
            </h2>
            <div className="flex-1 min-h-0">
               <ImageUpload 
                 onImageSelected={handleImageSelected} 
                 selectedImage={originalImage}
                 landmarks={landmarks}
                 onFeatureClick={handleFeatureClick}
                 isDetecting={isDetectingFace}
               />
            </div>
          </div>
          <div className="h-full flex flex-col space-y-4">
            <h2 className="text-lg font-semibold text-slate-300 flex items-center">
              <span className="w-2 h-2 rounded-full bg-purple-500 mr-2"></span>
              AI Result
            </h2>
            <div className="flex-1 min-h-0">
              <ResultViewer 
                resultImage={resultImage} 
                onDownload={handleDownload}
                placeholder={status === AppStatus.PROCESSING ? "Generating..." : undefined}
              />
            </div>
          </div>
        </div>

        {/* Prompt Input */}
        <div className="w-full max-w-3xl mx-auto space-y-4">
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe how you want to edit the image..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 pr-32 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none h-24 shadow-inner"
            />
            <div className="absolute bottom-4 right-4">
              <Button 
                onClick={handleGenerate} 
                isLoading={status === AppStatus.PROCESSING}
                disabled={!originalImage}
                className="shadow-xl"
              >
                Generate
              </Button>
            </div>
          </div>
          {errorMessage && (
            <div className="text-red-400 text-sm text-center bg-red-900/20 p-2 rounded border border-red-900/50">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Controls Section */}
        {originalImage && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 border-t border-slate-800 pt-8">
            
            {/* LEFT COLUMN: Quick Actions & Basics */}
            <div className="lg:col-span-5 space-y-8">
              
              {/* Quick Actions */}
              <section>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Quick Edits</h3>
                <div className="grid grid-cols-2 gap-3">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => handleQuickAction(action)}
                      className="text-left px-4 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 transition-all text-sm font-medium text-slate-200 group"
                    >
                      <span className="group-hover:text-brand-400 transition-colors">{action.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Adjustments */}
              <section className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50">
                 <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Adjustments</h3>
                 
                 <div className="space-y-6">
                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-2">
                        <span>Brightness</span>
                        <span>{brightness > 0 ? `+${brightness}` : brightness}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="-50" 
                        max="50" 
                        value={brightness} 
                        onChange={(e) => setBrightness(parseInt(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-2">
                        <span>Contrast</span>
                        <span>{contrast > 0 ? `+${contrast}` : contrast}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="-50" 
                        max="50" 
                        value={contrast} 
                        onChange={(e) => setContrast(parseInt(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-2">
                        <span>Background Blur</span>
                        <span>{blurStrength}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={blurStrength} 
                        onChange={(e) => setBlurStrength(parseInt(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                      />
                    </div>
                 </div>
              </section>

              {/* Aspect Ratio */}
              <section>
                 <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Aspect Ratio</h3>
                 <div className="flex flex-wrap gap-2">
                    {ASPECT_RATIOS.map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setAspectRatio(ratio)}
                        className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                          aspectRatio === ratio 
                            ? 'bg-brand-600 border-brand-500 text-white' 
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                 </div>
              </section>

            </div>

            {/* RIGHT COLUMN: Advanced Studios */}
            <div className="lg:col-span-7 space-y-8">
              
              {/* Face Shape & Makeup Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* Face Shape */}
                <section>
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Face Shape</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {FACE_SHAPE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => setSelectedFaceShape(prev => prev === option.id ? null : option.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                          selectedFaceShape === option.id
                            ? 'bg-purple-600/20 border-purple-500 text-purple-200'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Virtual Makeup */}
                <section>
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Virtual Makeup</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {MAKEUP_OPTIONS.map((option) => {
                       const isActive = activeMakeup.includes(option.id);
                       return (
                        <button
                          key={option.id}
                          onClick={() => toggleMakeup(option.id)}
                          className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                            isActive
                              ? 'bg-pink-600/20 border-pink-500 text-pink-200'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {option.label}
                        </button>
                       );
                    })}
                  </div>
                </section>
              </div>

              {/* Fashion & Culture Studio */}
              <section className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Fashion & Culture Studio</h3>
                  {selectedClothing && (
                    <button 
                      onClick={() => {setSelectedClothing(null); setSelectedClothingColor(null);}} 
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Clothing Type */}
                  <div className="flex flex-wrap gap-2">
                    {CLOTHING_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => setSelectedClothing(prev => prev === option.id ? null : option.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          selectedClothing === option.id
                            ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-900/50'
                            : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  {/* Clothing Color */}
                  <div className="flex items-center space-x-3 pt-2 border-t border-slate-700/50">
                    <span className="text-xs text-slate-500 font-medium">Color:</span>
                    <div className="flex flex-wrap gap-2">
                      {CLOTHING_COLOR_OPTIONS.map((color) => (
                        <button
                          key={color.id}
                          onClick={() => setSelectedClothingColor(prev => prev === color.id ? null : color.id)}
                          className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none ${
                            selectedClothingColor === color.id ? `scale-110 ${color.ring} ring-2 ring-offset-2 ring-offset-slate-800` : 'border-slate-600'
                          }`}
                          style={{ backgroundColor: color.hex }}
                          title={color.label}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Background Studio */}
              <section className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Background Studio</h3>
                  {selectedBackground && (
                    <button 
                      onClick={() => setSelectedBackground(null)} 
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                   {/* Solid Colors */}
                   <div className="flex items-center space-x-3">
                     <span className="text-xs text-slate-500 font-medium w-12">Solids</span>
                     <div className="flex flex-wrap gap-2">
                       {BACKGROUND_OPTIONS.filter(o => o.type === 'color').map((bg) => (
                         <button
                           key={bg.id}
                           onClick={() => setSelectedBackground(prev => prev === bg.id ? null : bg.id)}
                           className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none ${
                             selectedBackground === bg.id ? `scale-110 ${bg.ring} ring-2 ring-offset-2 ring-offset-slate-800` : 'border-slate-600'
                           }`}
                           style={{ backgroundColor: bg.hex }}
                           title={bg.label}
                         />
                       ))}
                     </div>
                   </div>

                   {/* Scenes */}
                   <div className="flex items-center space-x-3">
                     <span className="text-xs text-slate-500 font-medium w-12">Scenes</span>
                     <div className="flex flex-wrap gap-2">
                       {BACKGROUND_OPTIONS.filter(o => o.type === 'scene').map((bg) => (
                         <button
                           key={bg.id}
                           onClick={() => setSelectedBackground(prev => prev === bg.id ? null : bg.id)}
                           className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                             selectedBackground === bg.id
                               ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                               : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                           }`}
                         >
                           {bg.label}
                         </button>
                       ))}
                     </div>
                   </div>
                </div>
              </section>

              {/* Creative Styles */}
              <section>
                 <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Creative Styles</h3>
                 <div className="flex flex-wrap gap-2">
                    {STYLE_PRESETS.map((style) => (
                      <button
                        key={style.id}
                        onClick={() => setSelectedStyle(style.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          selectedStyle === style.id 
                            ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/50' 
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {style.label}
                      </button>
                    ))}
                 </div>
              </section>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}