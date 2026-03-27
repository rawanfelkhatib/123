import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Sparkles, Loader2, RefreshCw, ChevronRight, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeItem, generateOutfitImage, StylingAnalysis, OutfitSuggestion } from './services/stylistService';
import { cn } from './lib/utils';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<StylingAnalysis | null>(null);
  const [generatingImages, setGeneratingImages] = useState<Record<string, boolean>>({});

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
      setAnalysis(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
  } as any);

  const handleAnalyze = async () => {
    if (!preview || !file) return;
    setLoading(true);
    try {
      const result = await analyzeItem(preview, file.type);
      setAnalysis(result);
      
      // Automatically start generating images for each outfit
      const newGeneratingStates: Record<string, boolean> = {};
      result.outfits.forEach(o => {
        newGeneratingStates[o.type] = true;
      });
      setGeneratingImages(newGeneratingStates);

      // Generate images in parallel
      const imagePromises = result.outfits.map(async (outfit) => {
        try {
          const imageUrl = await generateOutfitImage(outfit.imagePrompt);
          setAnalysis(prev => {
            if (!prev) return null;
            return {
              ...prev,
              outfits: prev.outfits.map(o => 
                o.type === outfit.type ? { ...o, imageUrl } : o
              )
            };
          });
        } catch (err) {
          console.error(`Failed to generate image for ${outfit.type}:`, err);
        } finally {
          setGeneratingImages(prev => ({ ...prev, [outfit.type]: false }));
        }
      });

      await Promise.all(imagePromises);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Something went wrong during analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="py-12 px-6 text-center max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4"
        >
          <Sparkles className="w-4 h-4" />
          <span>AI-Powered Fashion Assistant</span>
        </motion.div>
        <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight mb-6">
          Virtual <span className="text-accent italic">Stylist</span>
        </h1>
        <p className="text-lg text-ink/60 max-w-2xl mx-auto">
          Upload a difficult-to-match item and let our AI curate three perfect outfits for any occasion.
        </p>
      </header>

      <main className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Upload & Item Info */}
          <div className="lg:col-span-4 space-y-8">
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-black/5">
              <h2 className="text-xl font-display font-semibold mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Your Item
              </h2>
              
              <div 
                {...getRootProps()} 
                className={cn(
                  "relative aspect-[3/4] rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden flex flex-col items-center justify-center cursor-pointer",
                  isDragActive ? "border-accent bg-accent/5" : "border-black/10 hover:border-accent/50 hover:bg-black/[0.02]",
                  preview ? "border-none" : ""
                )}
              >
                <input {...getInputProps()} />
                {preview ? (
                  <>
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-white font-medium">Change Image</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6">
                    <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center mx-auto mb-4">
                      <Upload className="w-6 h-6 text-ink/40" />
                    </div>
                    <p className="text-sm font-medium text-ink/60">
                      {isDragActive ? "Drop it here" : "Drag & drop or click to upload"}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleAnalyze}
                disabled={!preview || loading}
                className={cn(
                  "w-full mt-6 py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2",
                  !preview || loading 
                    ? "bg-black/5 text-ink/20 cursor-not-allowed" 
                    : "bg-ink text-white hover:bg-ink/90 active:scale-[0.98]"
                )}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Style This Item
                  </>
                )}
              </button>
            </section>

            <AnimatePresence>
              {analysis && (
                <motion.section
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-black/5 space-y-6"
                >
                  <div>
                    <h3 className="text-xs uppercase tracking-widest font-bold text-ink/40 mb-3">Analysis</h3>
                    <p className="text-sm leading-relaxed">{analysis.itemDescription}</p>
                  </div>

                  <div>
                    <h3 className="text-xs uppercase tracking-widest font-bold text-ink/40 mb-3">Color Palette</h3>
                    <div className="flex gap-2">
                      {analysis.colorPalette.map((color, i) => (
                        <div 
                          key={i} 
                          className="w-8 h-8 rounded-full border border-black/5 shadow-sm"
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs uppercase tracking-widest font-bold text-ink/40 mb-3">Stylist Notes</h3>
                    <p className="text-sm italic text-ink/70">"{analysis.styleNotes}"</p>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Outfits */}
          <div className="lg:col-span-8">
            <div className="space-y-12">
              {!analysis && !loading && (
                <div className="h-[600px] rounded-3xl border-2 border-dashed border-black/5 flex flex-col items-center justify-center text-center p-12">
                  <div className="w-20 h-20 rounded-full bg-black/5 flex items-center justify-center mb-6">
                    <Sparkles className="w-10 h-10 text-ink/10" />
                  </div>
                  <h3 className="text-2xl font-display font-semibold mb-2 text-ink/40">Ready to style</h3>
                  <p className="text-ink/30 max-w-sm">
                    Upload a photo of your item to see curated outfit suggestions and visualizations.
                  </p>
                </div>
              )}

              {loading && !analysis && (
                <div className="space-y-8">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="animate-pulse bg-white rounded-3xl p-8 h-[400px] border border-black/5" />
                  ))}
                </div>
              )}

              {analysis && (
                <div className="space-y-12">
                  {analysis.outfits.map((outfit, index) => (
                    <motion.div
                      key={outfit.type}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-white rounded-[40px] overflow-hidden shadow-sm border border-black/5 flex flex-col md:flex-row"
                    >
                      <div className="md:w-1/2 aspect-square relative bg-[#f0f0f0]">
                        <AnimatePresence mode="wait">
                          {generatingImages[outfit.type] ? (
                            <motion.div 
                              key="loading"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center"
                            >
                              <Loader2 className="w-10 h-10 animate-spin text-accent mb-4" />
                              <p className="text-sm font-medium text-ink/40">Visualizing your {outfit.type.toLowerCase()} look...</p>
                            </motion.div>
                          ) : outfit.imageUrl ? (
                            <motion.img
                              key="image"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              src={outfit.imageUrl}
                              alt={outfit.type}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <p className="text-xs text-ink/20">Image generation failed</p>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-6">
                          <span className="px-4 py-1.5 rounded-full bg-accent text-white text-xs font-bold uppercase tracking-widest">
                            {outfit.type}
                          </span>
                          {outfit.imageUrl && (
                            <div className="flex items-center gap-1 text-green-600 text-xs font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Visualized
                            </div>
                          )}
                        </div>
                        <h3 className="text-3xl font-display font-bold mb-6 leading-tight">
                          The Perfect {outfit.type} Ensemble
                        </h3>
                        <p className="text-ink/60 leading-relaxed mb-8">
                          {outfit.description}
                        </p>
                        <div className="pt-8 border-t border-black/5">
                          <button className="text-sm font-bold flex items-center gap-2 hover:text-accent transition-colors group">
                            View Shopping List
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer / Floating Action */}
      {analysis && (
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50"
        >
          <button 
            onClick={() => {
              setAnalysis(null);
              setPreview(null);
              setFile(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bg-ink text-white px-8 py-4 rounded-full font-bold shadow-2xl flex items-center gap-3 hover:scale-105 active:scale-95 transition-all"
          >
            <RefreshCw className="w-5 h-5" />
            Style Another Item
          </button>
        </motion.div>
      )}
    </div>
  );
}
