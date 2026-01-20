
import React, { useState, useCallback, useRef } from 'react';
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
        setGenState(prev => ({ ...prev, resultUrl: null, error: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  const generate = async () => {
    if (!sourceImage) return;

    setGenState(prev => ({ ...prev, isGenerating: true, error: null }));
    try {
      const result = await editImageWithGemini(sourceImage, params);
      setGenState(prev => ({ ...prev, isGenerating: false, resultUrl: result }));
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
            <p className="text-xs text-slate-400">Powered by Gemini 2.5 Flash</p>
          </div>
        </div>
        <div className="hidden md:block text-sm text-slate-500 italic">
          Select an image and adjust the camera angle in 3D
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1600px] mx-auto w-full">
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-1">
          {/* Upload Section */}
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
                <>
                  <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <span className="text-sm text-slate-400">Click to upload image</span>
                </>
              )}
            </div>
          </section>

          {/* Camera Parameters */}
          <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex-1">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6">Camera Controls</h2>
            
            <div className="space-y-8">
              {/* Azimuth */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium">Azimuth (Rotation)</label>
                  <span className="text-xs text-indigo-400 font-mono">{Math.round(params.azimuth)}°</span>
                </div>
                <input 
                  type="range" min="0" max="315" step="45" value={params.azimuth} 
                  onChange={(e) => handleParamChange({ ...params, azimuth: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between mt-1 text-[10px] text-slate-500 uppercase">
                  <span>Front</span>
                  <span>Right</span>
                  <span>Back</span>
                  <span>Left</span>
                </div>
              </div>

              {/* Elevation */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium">Elevation (Angle)</label>
                  <span className="text-xs text-indigo-400 font-mono">{params.elevation}°</span>
                </div>
                <input 
                  type="range" min="-30" max="60" step="30" value={params.elevation} 
                  onChange={(e) => handleParamChange({ ...params, elevation: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between mt-1 text-[10px] text-slate-500 uppercase">
                  <span>Low</span>
                  <span>Eye</span>
                  <span>High</span>
                </div>
              </div>

              {/* Distance */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium">Distance (Shot)</label>
                  <span className="text-xs text-indigo-400 font-mono">{params.distance.toFixed(1)}x</span>
                </div>
                <input 
                  type="range" min="0.6" max="1.4" step="0.4" value={params.distance} 
                  onChange={(e) => handleParamChange({ ...params, distance: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between mt-1 text-[10px] text-slate-500 uppercase">
                  <span>Close</span>
                  <span>Medium</span>
                  <span>Wide</span>
                </div>
              </div>
            </div>

            <div className="mt-10 p-4 bg-slate-950/50 rounded-xl border border-slate-800">
              <p className="text-[10px] font-semibold text-slate-500 uppercase mb-2">Generated Prompt</p>
              <code className="text-xs text-indigo-300 break-words leading-relaxed block bg-slate-950 p-2 rounded">
                {genState.currentPrompt}
              </code>
            </div>

            <button 
              onClick={generate}
              disabled={!sourceImage || genState.isGenerating}
              className={`w-full mt-6 py-4 rounded-xl font-bold transition-all shadow-xl
                ${!sourceImage || genState.isGenerating 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 active:scale-[0.98] shadow-indigo-500/20'}`}
            >
              {genState.isGenerating ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : 'Generate View'}
            </button>

            {genState.error && (
              <p className="mt-4 text-xs text-red-400 text-center p-3 bg-red-400/10 rounded-lg border border-red-400/20">
                {genState.error}
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Viewport & Results */}
        <div className="lg:col-span-8 flex flex-col gap-6 order-1 lg:order-2">
          {/* 3D Viewport */}
          <div className="aspect-[16/9] w-full relative group">
            <div className="absolute top-4 left-4 z-10 bg-indigo-600/90 text-[10px] px-2 py-1 rounded text-white font-bold uppercase tracking-widest pointer-events-none">
              Live 3D Viewport
            </div>
            <CameraScene params={params} onChange={handleParamChange} imageUrl={sourceImage} />
            <div className="absolute bottom-4 right-4 text-[10px] text-slate-500 pointer-events-none">
              Drag handles or use sliders to rotate
            </div>
          </div>

          {/* Results Area */}
          <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex-1 min-h-[400px] flex flex-col">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Output</h2>
            <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center relative">
              {genState.resultUrl ? (
                <img src={genState.resultUrl} className="max-w-full max-h-full object-contain" alt="Generated" />
              ) : (
                <div className="flex flex-col items-center gap-4 text-slate-600">
                  {genState.isGenerating ? (
                    <div className="animate-pulse flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      </div>
                      <p className="text-sm font-medium">Dreaming up a new perspective...</p>
                    </div>
                  ) : (
                    <>
                      <svg className="w-16 h-16 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-sm">Adjust camera and click generate to see results</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Footer info */}
      <footer className="p-6 text-center text-slate-500 text-xs border-t border-slate-900 mt-auto">
        Multi-angle image generation via Gemini 2.5 Flash • 3D Controls with Three.js
      </footer>
    </div>
  );
};

export default App;
