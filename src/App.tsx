/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Download, 
  Image as ImageIcon, 
  Loader2, 
  ChevronLeft, 
  ChevronRight, 
  Info,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';

// --- Types ---

interface DatasetSplit {
  config: string;
  split: string;
  num_examples?: number;
}

interface DatasetRow {
  row_idx: number;
  row: {
    [key: string]: any;
  };
}

interface ApiResponse<T> {
  rows?: T[];
  splits?: T[];
  error?: string;
}

// --- Components ---

export default function App() {
  const [datasetId, setDatasetId] = useState('matrixglitch/vintagescifi-19k-nocaptions');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<DatasetRow[]>([]);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(12);
  const [splitInfo, setSplitInfo] = useState<DatasetSplit | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ current: 0, total: 0 });
  const [isStopping, setIsStopping] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [volumeSize] = useState(250); // Smaller volumes for better stability
  const [currentVolume, setCurrentVolume] = useState(0);
  const [startVolume, setStartVolume] = useState(1);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogs(prev => [msg, ...prev].slice(0, 50));
    console.log(msg);
  };

  const fetchDatasetInfo = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      // 1. Get splits
      const splitRes = await fetch(`https://datasets-server.huggingface.co/splits?dataset=${id}`);
      const splitData = await splitRes.json();

      if (splitData.error) {
        throw new Error(splitData.error);
      }

      let firstSplit = splitData.splits[0];
      
      // If num_examples is missing, try to get it from /info
      if (firstSplit.num_examples === undefined) {
        const infoRes = await fetch(`https://datasets-server.huggingface.co/info?dataset=${id}`);
        const infoData = await infoRes.json();
        if (infoData.dataset_info && infoData.dataset_info[firstSplit.config]) {
          const configInfo = infoData.dataset_info[firstSplit.config];
          if (configInfo.splits && configInfo.splits[firstSplit.split]) {
            firstSplit.num_examples = configInfo.splits[firstSplit.split].num_examples;
          }
        }
      }

      setSplitInfo(firstSplit);
      
      // 2. Get initial rows
      await fetchRows(id, firstSplit.config, firstSplit.split, 0);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dataset info. Make sure the ID is correct.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRows = async (id: string, config: string, split: string, newOffset: number) => {
    setLoading(true);
    try {
      const rowRes = await fetch(
        `https://datasets-server.huggingface.co/rows?dataset=${id}&config=${config}&split=${split}&offset=${newOffset}&length=${limit}`
      );
      const rowData = await rowRes.json();

      if (rowData.error) {
        throw new Error(rowData.error);
      }

      setRows(rowData.rows);
      setOffset(newOffset);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch rows.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasetInfo(datasetId);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    fetchDatasetInfo(datasetId);
  };

  const handlePageChange = (direction: 'next' | 'prev') => {
    if (!splitInfo) return;
    const newOffset = direction === 'next' ? offset + limit : Math.max(0, offset - limit);
    fetchRows(datasetId, splitInfo.config, splitInfo.split, newOffset);
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failed', err);
      setAlertMsg(`Download failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const downloadAllVisible = async () => {
    if (rows.length === 0) return;
    setDownloading(true);
    setDownloadProgress({ current: 0, total: rows.length });
    const zip = new JSZip();
    const folder = zip.folder("visible_images");

    try {
      const promises = rows.map(async (row, idx) => {
        const imageUrl = findImageUrl(row.row);
        if (imageUrl) {
          try {
            const proxyUrl = `/api/proxy?url=${encodeURIComponent(imageUrl)}`;
            const response = await fetch(proxyUrl);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const blob = await response.blob();
            folder?.file(`image_${offset + idx}.png`, blob);
          } catch (e) {
            console.error(`Failed to download image ${idx}`, e);
          }
        }
        setDownloadProgress(prev => ({ ...prev, current: prev.current + 1 }));
      });

      await Promise.all(promises);
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `${datasetId.split('/').pop()}_visible_batch.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Batch download failed', err);
      setAlertMsg(`Batch download failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setDownloading(false);
    }
  };

  const downloadAll = async () => {
    if (!splitInfo || splitInfo.num_examples === undefined) {
      setAlertMsg("Cannot determine the total number of images for this dataset.");
      return;
    }
    setShowConfirm(true);
  };

  const fetchWithRetry = async (url: string, options: RequestInit = {}, retries = 3, backoff = 1500): Promise<Response> => {
    try {
      addLog(`Fetching: ${url.substring(0, 60)}...`);
      const response = await fetch(url, options);
      if (!response.ok) {
        if (response.status === 429 && retries > 0) {
          addLog("Rate limited (429). Waiting 5s...");
          await new Promise(resolve => setTimeout(resolve, 5000));
          return fetchWithRetry(url, options, retries - 1, backoff * 2);
        }
        throw new Error(`HTTP ${response.status}`);
      }
      return response;
    } catch (err: any) {
      if (retries > 0) {
        addLog(`Retry ${4 - retries}/3 for error: ${err.message}`);
        await new Promise(resolve => setTimeout(resolve, backoff));
        return fetchWithRetry(url, options, retries - 1, backoff * 1.5);
      }
      addLog(`Final failure: ${err.message}`);
      throw err;
    }
  };

  const startFullDownload = async () => {
    setShowConfirm(false);
    if (!splitInfo || splitInfo.num_examples === undefined) return;
    
    const total = splitInfo.num_examples;
    setDownloading(true);
    setIsStopping(false);
    setLogs([`Starting full download from Volume ${startVolume}...`]);
    
    const volumeSizeFixed = 100; // Smaller volumes for better memory
    const totalVolumes = Math.ceil(total / volumeSizeFixed);
    
    // Initialize progress with the offset from previous volumes
    const initialOffset = (startVolume - 1) * volumeSizeFixed;
    setDownloadProgress({ current: initialOffset, total: total });

    try {
      for (let v = startVolume - 1; v < totalVolumes; v++) {
        if (isStopping) break;
        
        setCurrentVolume(v + 1);
        addLog(`--- Starting Volume ${v + 1} of ${totalVolumes} ---`);
        
        const volumeZip = new JSZip();
        const folder = volumeZip.folder(`volume_${v + 1}`);
        const volumeEnd = Math.min((v + 1) * volumeSizeFixed, total);
        
        // Process volume in batches
        const batchSize = 50; 
        let volumeOffset = v * volumeSizeFixed;
        
        while (volumeOffset < volumeEnd) {
          if (isStopping) break;
          
          const fetchLength = Math.min(batchSize, volumeEnd - volumeOffset);
          const rowRes = await fetchWithRetry(
            `https://datasets-server.huggingface.co/rows?dataset=${datasetId}&config=${splitInfo.config}&split=${splitInfo.split}&offset=${volumeOffset}&length=${fetchLength}`
          );
          const rowData = await rowRes.json();
          if (rowData.error) throw new Error(rowData.error);

          // Process rows in parallel with a concurrency limit of 5
          const concurrencyLimit = 5;
          const rowsToProcess = [...rowData.rows];
          let processedInBatch = 0;

          const processRow = async (row: any, indexInBatch: number) => {
            if (isStopping) return;
            const absoluteIndex = volumeOffset + indexInBatch;
            const imageUrl = findImageUrl(row.row);
            
            if (imageUrl) {
              try {
                const proxyUrl = `/api/proxy?url=${encodeURIComponent(imageUrl)}`;
                const response = await fetchWithRetry(proxyUrl);
                const blob = await response.blob();
                folder?.file(`image_${absoluteIndex}.png`, blob);
                addLog(`Saved image ${absoluteIndex}`);
              } catch (e) {
                addLog(`Skipped image ${absoluteIndex}`);
              }
            }
            setDownloadProgress(prev => ({ ...prev, current: prev.current + 1 }));
            // Small delay to prevent burst congestion
            await new Promise(resolve => setTimeout(resolve, 50));
          };

          // Run workers
          const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (rowsToProcess.length > 0 && !isStopping) {
              const row = rowsToProcess.shift();
              const originalIndex = rowData.rows.indexOf(row);
              await processRow(row, originalIndex);
            }
          });

          await Promise.all(workers);

          volumeOffset += fetchLength;
          // Short delay between batches
          await new Promise(resolve => setTimeout(resolve, 200));
        }

        if (!isStopping) {
          addLog(`Generating ZIP for Volume ${v + 1}...`);
          const content = await volumeZip.generateAsync({ type: "blob" });
          const link = document.createElement('a');
          const url = URL.createObjectURL(content);
          link.href = url;
          link.download = `${datasetId.split('/').pop()}_vol_${v + 1}.zip`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          // CRITICAL: Revoke URL to free memory
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          
          addLog(`Volume ${v + 1} downloaded successfully.`);
          
          if (v < totalVolumes - 1) {
            addLog("Waiting 5s before next volume...");
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }
      }
    } catch (err: any) {
      addLog(`CRITICAL ERROR: ${err.message}`);
      setError(`Download failed: ${err.message}`);
    } finally {
      setDownloading(false);
      setIsStopping(false);
      setCurrentVolume(0);
    }
  };

  const findImageUrl = (row: any): string | null => {
    // Hugging Face image datasets often have a field with 'image' in the name
    // or the field itself is an object with a 'src' or 'url'
    for (const key in row) {
      const val = row[key];
      if (typeof val === 'string' && (val.startsWith('http') || val.startsWith('data:image'))) {
        return val;
      }
      if (val && typeof val === 'object' && val.src) {
        return val.src;
      }
      if (val && typeof val === 'object' && val.url) {
        return val.url;
      }
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-orange-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-600/20">
              <ImageIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">HF Dataset Explorer</h1>
              <p className="text-[10px] text-white/40 uppercase tracking-widest font-medium">Image Extractor</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowInfo(!showInfo)}
              className="p-2 hover:bg-white/5 rounded-full transition-colors text-white/60 hover:text-white"
            >
              <Info className="w-5 h-5" />
            </button>
            <a 
              href="https://huggingface.co/datasets" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-white/40 hover:text-white transition-colors"
            >
              Browse HF <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Search Bar */}
        <section className="mb-12">
          <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-white/20" />
            </div>
            <input 
              type="text" 
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
              placeholder="Enter Hugging Face Dataset ID (e.g. user/dataset)"
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-32 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all text-sm"
            />
            <button 
              type="submit"
              disabled={loading}
              className="absolute right-2 top-2 bottom-2 px-6 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-bold transition-all flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Fetch'}
            </button>
          </form>
          <div className="mt-4 flex justify-center gap-4 text-[10px] text-white/30 uppercase tracking-widest">
            <span>Example: matrixglitch/vintagescifi-19k-nocaptions</span>
            <span>•</span>
            <span>Example: fashion_mnist</span>
          </div>
        </section>

        {/* Info Panel */}
        <AnimatePresence>
          {showInfo && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-8"
            >
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8 grid md:grid-grid-cols-2 gap-8">
                <div>
                  <h3 className="text-orange-500 font-bold mb-4 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> How it works
                  </h3>
                  <p className="text-sm text-white/60 leading-relaxed">
                    This app connects to the <strong>Hugging Face Datasets Server API</strong>. 
                    When you enter a dataset ID, it fetches the available splits (like 'train' or 'test') 
                    and then retrieves rows of data. If the dataset contains images, this explorer 
                    identifies the image URLs or base64 data and displays them in the gallery.
                  </p>
                </div>
                <div>
                  <h3 className="text-orange-500 font-bold mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5" /> Using other datasets
                  </h3>
                  <p className="text-sm text-white/60 leading-relaxed">
                    You can use any public image dataset from Hugging Face. Simply copy the ID 
                    (e.g., <code className="bg-white/10 px-1 rounded text-orange-400">google/fleurs</code>) 
                    from the dataset page and paste it into the search bar. The explorer will 
                    automatically try to find image fields in the dataset rows.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => handlePageChange('prev')}
              disabled={offset === 0 || loading || downloading}
              className="p-3 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-white/60">
              Showing <span className="text-white">{offset + 1}</span> - <span className="text-white">{offset + rows.length}</span>
              {splitInfo?.num_examples !== undefined && <span className="ml-2 opacity-40">of {splitInfo.num_examples.toLocaleString()}</span>}
            </div>
            <button 
              onClick={() => handlePageChange('next')}
              disabled={rows.length < limit || loading || downloading}
              className="p-3 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            <button 
              onClick={downloadAllVisible}
              disabled={rows.length === 0 || downloading}
              className="w-full sm:w-auto px-6 py-3 bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-50 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Visible
            </button>
            
            <button 
              onClick={downloadAll}
              disabled={!splitInfo || downloading}
              className="w-full sm:w-auto px-8 py-3 bg-orange-600 text-white hover:bg-orange-500 disabled:opacity-50 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Package className="w-4 h-4" />
                  Download Full Dataset
                </>
              )}
            </button>
          </div>
        </div>

        {/* Download Progress */}
        <AnimatePresence>
          {downloading && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mb-8 bg-orange-600/10 border border-orange-600/20 rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
                    <Download className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Downloading Dataset</h4>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">Please keep this tab open</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-orange-500">
                    {Math.round((downloadProgress.current / downloadProgress.total) * 100)}%
                  </span>
                  <p className="text-[10px] text-white/40">
                    {currentVolume > 0 ? `Volume ${currentVolume}: ` : ''}
                    {downloadProgress.current.toLocaleString()} / {downloadProgress.total.toLocaleString()}
                  </p>
                </div>
              </div>
              
              <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mb-6">
                <motion.div 
                  className="h-full bg-orange-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${(downloadProgress.current / downloadProgress.total) * 100}%` }}
                />
              </div>

              <div className="mb-6">
                <h4 className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-2">Live Debug Logs</h4>
                <div className="h-32 overflow-y-auto bg-black/60 rounded-lg p-3 font-mono text-[9px] text-green-500/80 space-y-1 scrollbar-thin scrollbar-thumb-white/10">
                  {logs.map((log, i) => (
                    <div key={i} className="border-b border-white/5 pb-1 last:border-0">
                      <span className="opacity-40 mr-2">[{new Date().toLocaleTimeString()}]</span>
                      {log}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button 
                  onClick={() => setIsStopping(true)}
                  disabled={isStopping}
                  className="text-[10px] uppercase tracking-widest font-bold text-white/40 hover:text-red-500 transition-colors"
                >
                  {isStopping ? 'Stopping...' : 'Cancel Download'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex items-center gap-4 text-red-400 mb-8">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {loading && rows.length === 0 ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square bg-white/5 rounded-3xl animate-pulse" />
            ))
          ) : (
            rows.map((row, idx) => {
              const imageUrl = findImageUrl(row.row);
              return (
                <motion.div 
                  key={row.row_idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative aspect-square bg-white/5 rounded-3xl overflow-hidden border border-white/5 hover:border-orange-500/30 transition-all"
                >
                  {imageUrl ? (
                    <>
                      <img 
                        src={imageUrl} 
                        alt={`Dataset item ${row.row_idx}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-white/60">ID: {row.row_idx}</span>
                          <button 
                            onClick={() => downloadImage(imageUrl, `image_${row.row_idx}.png`)}
                            className="p-2 bg-white text-black rounded-lg hover:bg-orange-500 hover:text-white transition-all shadow-xl"
                            title="Download Image"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/20 gap-2">
                      <ImageIcon className="w-8 h-8" />
                      <span className="text-[10px] uppercase tracking-widest">No Image Found</span>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* Empty State */}
        {!loading && rows.length === 0 && !error && (
          <div className="py-32 flex flex-col items-center justify-center text-white/20">
            <Package className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-sm uppercase tracking-widest font-medium">No data found for this dataset</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-white/5 mt-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-2 text-white/40 text-xs">
            <span>Powered by</span>
            <span className="text-white font-bold">Hugging Face API</span>
          </div>
          <div className="flex gap-8 text-[10px] uppercase tracking-widest font-bold text-white/30">
            <a href="#" className="hover:text-orange-500 transition-colors">Documentation</a>
            <a href="#" className="hover:text-orange-500 transition-colors">Privacy</a>
            <a href="#" className="hover:text-orange-500 transition-colors">Terms</a>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AnimatePresence>
        {showConfirm && splitInfo && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-[#151515] border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
            >
              <div className="w-16 h-16 bg-orange-600/20 rounded-2xl flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">Large Download Warning</h3>
              <p className="text-sm text-white/60 mb-6 leading-relaxed">
                This dataset contains <span className="text-white font-bold">{splitInfo.num_examples?.toLocaleString()}</span> images. 
                To prevent memory errors, the app will download them in <strong>Volumes of {volumeSize} images</strong> each.
              </p>
              
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-4 mb-8">
                <h4 className="text-[10px] uppercase tracking-widest font-bold text-orange-500 mb-2 flex items-center gap-2">
                  <Info className="w-3 h-3" /> Firefox Optimization
                </h4>
                <ul className="text-[11px] text-white/50 space-y-2 list-disc pl-4">
                  <li>When the first download finishes, click <strong>"Allow"</strong> on the browser prompt to enable auto-downloads.</li>
                  <li>In Firefox Settings, uncheck <strong>"Always ask you where to save files"</strong> to skip the manual "Save" dialog.</li>
                </ul>
              </div>

              <div className="mb-8">
                <label className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-2 block">
                  Resume from Volume
                </label>
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    min="1"
                    max={Math.ceil((splitInfo.num_examples || 0) / 100)}
                    value={startVolume}
                    onChange={(e) => setStartVolume(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                  <span className="text-[10px] text-white/30 whitespace-nowrap">
                    of {Math.ceil((splitInfo.num_examples || 0) / 100)}
                  </span>
                </div>
                <p className="text-[9px] text-white/30 mt-2 italic">
                  * Each volume contains 100 images.
                </p>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={startFullDownload}
                  className="flex-1 px-6 py-3 bg-orange-600 hover:bg-orange-500 rounded-xl text-sm font-bold transition-all"
                >
                  Download All
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {alertMsg && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-[#151515] border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-600/20 rounded-2xl flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">Notice</h3>
              <p className="text-sm text-white/60 mb-8 leading-relaxed">
                {alertMsg}
              </p>
              <button 
                onClick={() => setAlertMsg(null)}
                className="w-full px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold transition-all"
              >
                Dismiss
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
