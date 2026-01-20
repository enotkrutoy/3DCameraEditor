
import React, { useState, useRef } from 'react';
import CameraScene from './components/CameraScene';
import { CameraParams, GenerationState, AZIMUTH_MAP, ELEVATION_MAP, DISTANCE_MAP } from './types';
import { buildCameraPrompt, editImageWithGemini } from './services/geminiService';

const App: React.FC = () => {
  const [params, setParams] = useState<CameraParams>({
    azimuth: 0,
    elevation: 0,
    distance: 1.0,
  });

  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [genState, setGenState] = useState<GenerationState>({
    isGenerating: false,
    resultUrl: null,
    responseText: null,
    error: null,
    currentPrompt: buildCameraPrompt({ azimuth: 0, elevation: 0, distance: 1.0 }),
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleParamChange = (newParams: CameraParams) => {
    setParams(newParams);
    setGenState(prev => ({ ...prev, currentPrompt: buildCameraPrompt(newParams) }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSourceImage(reader.result as string);
        setGenState(prev => ({ ...prev, resultUrl: null, responseText: null, error: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  const generate = async () => {
    if (!sourceImage) return;

    setGenState(prev => ({ ...prev, isGenerating: true, error: null, resultUrl: null, responseText: null }));
    try {
      const result = await editImageWithGemini(sourceImage, params);
      setGenState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        resultUrl: result.imageUrl,
        responseText: result.text 
      }));
    } catch (err: any) {
      setGenState(prev => ({ ...prev, isGenerating: false, error: err.message }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="p-6 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Gemini 3D Camera Editor</h1>
            <p className="text-xs text-slate-400">Model: Gemini 2.5 Flash (Free Tier Optimized)</p>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1600px] mx-auto w-full">
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-1">
          <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Input</h2>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative h-48 rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-2
                ${sourceImage ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'}`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileUpload}
              />
              {sourceImage ? (
                <img src={sourceImage} className="absolute inset-0 w-full h-full object-cover rounded-xl opacity-80" alt="Source" />
              ) : (
                <span className="text-sm text-slate-400">Upload Image to Begin</span>
              )}
            </div>
          </section>

          <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex-1">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6">Camera Controls</h2>
            
            <div className="space-y-8">
              <div>
                <label className="text-sm font-medium block mb-2">Azimuth: {Math.round(params.azimuth)}°</label>
                <input 
                  type="range" min="0" max="315" step="45" value={params.azimuth} 
                  onChange={(e) => handleParamChange({ ...params, azimuth: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">Elevation: {params.elevation}°</label>
                <input 
                  type="range" min="-30" max="60" step="30" value={params.elevation} 
                  onChange={(e) => handleParamChange({ ...params, elevation: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">Distance: {params.distance.toFixed(1)}x</label>
                <input 
                  type="range" min="0.6" max="1.4" step="0.4" value={params.distance} 
                  onChange={(e) => handleParamChange({ ...params, distance: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </div>

            <button 
              onClick={generate}
              disabled={!sourceImage || genState.isGenerating}
              className={`w-full mt-10 py-4 rounded-xl font-bold transition-all shadow-xl
                ${!sourceImage || genState.isGenerating 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 active:scale-[0.98] shadow-indigo-500/20'}`}
            >
              {genState.isGenerating ? 'Analyzing...' : 'Predict View'}
            </button>

            {genState.error && (
              <div className="mt-4 p-3 bg-red-400/10 rounded-lg border border-red-400/20">
                <p className="text-[10px] text-red-400 font-bold uppercase mb-1 tracking-tighter">Quota Alert</p>
                <p className="text-[10px] text-red-300 leading-tight">{genState.error}</p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Viewport & Results */}
        <div className="lg:col-span-8 flex flex-col gap-6 order-1 lg:order-2">
          {/* 3D Viewport */}
          <div className="aspect-[16/9] w-full relative">
            <div className="absolute top-4 left-4 z-10 bg-indigo-600/90 text-[10px] px-2 py-1 rounded text-white font-bold uppercase tracking-widest pointer-events-none">
              3D Reference Scene
            </div>
            <CameraScene params={params} onChange={handleParamChange} imageUrl={sourceImage} />
          </div>

          {/* Results Area */}
          <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex-1 min-h-[400px] flex flex-col">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Gemini Perception Output</h2>
            <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center relative p-6">
              {genState.resultUrl ? (
                <img src={genState.resultUrl} className="max-w-full max-h-full object-contain" alt="Generated View" />
              ) : genState.responseText ? (
                <div className="text-center max-w-xl">
                  <div className="mb-4 text-indigo-400/50">
                    <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                    </svg>
                  </div>
                  <h3 className="text-indigo-400 font-bold text-xs uppercase tracking-widest mb-4">Perspective Description</h3>
                  <p className="text-slate-300 text-lg font-serif italic leading-relaxed">
                    "{genState.responseText}"
                  </p>
                  <div className="mt-8 p-3 bg-slate-900/50 rounded-lg text-[10px] text-slate-500 max-w-sm mx-auto">
                    Note: Your API Key appears to have restricted quota for image generation (nano-banana). 
                    Gemini 2.5 Flash is providing a textual multi-modal analysis of the new perspective.
                  </div>
                </div>
              ) : (
                <div className="text-slate-700 flex flex-col items-center gap-2">
                  <svg className="w-16 h-16 opacity-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <p className="text-sm">Position camera and predict perspective</p>
                </div>
              )}
              {genState.isGenerating && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-20">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs font-bold text-indigo-400 animate-pulse tracking-widest uppercase">Synthesizing...</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="p-4 text-center text-slate-600 text-[10px] border-t border-slate-900 uppercase tracking-[0.2em]">
        Gemini 2.5 Flash • Multi-Angle Inference Engine
      </footer>
    </div>
  );
};

export default App;
